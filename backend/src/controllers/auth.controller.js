const prisma = require('../config/prisma');
const { verifierPin, hacherPin } = require('../utils/hash');
const { genererTokenSession } = require('../services/token.service');
const genererTokenAleatoire = require('../utils/tokenAleatoire');
const {
  envoyerInvitation,
  envoyerReinitialisationPin,
  envoyerCodeVerification,
} = require('../services/email.service');

const DUREE_TOKEN_MINUTES = 10;
const DUREE_CODE_MINUTES = 5;

async function login(req, res, next) {
  try {
    const { email, code_pin } = req.body;

    if (!email || !code_pin) {
      return res.status(400).json({ erreur: 'Email et code PIN requis.' });
    }

    const utilisateur = await prisma.utilisateur.findUnique({ where: { email } });

    if (!utilisateur) {
      return res.status(401).json({ erreur: 'Identifiants invalides.' });
    }

    if (utilisateur.statut_compte !== 'actif') {
      return res.status(403).json({ erreur: 'Compte désactivé.' });
    }

    const pinValide = await verifierPin(code_pin, utilisateur.code_pin);

    if (!pinValide) {
      return res.status(401).json({ erreur: 'Identifiants invalides.' });
    }

    const token = genererTokenSession(utilisateur);

    res.json({
      token,
      utilisateur: {
        id_utilisateur: utilisateur.id_utilisateur,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        id_role: utilisateur.id_role,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function moi(req, res, next) {
  try {
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id_utilisateur: req.utilisateur.id_utilisateur },
      select: {
        id_utilisateur: true,
        nom: true,
        prenom: true,
        email: true,
        id_role: true,
        statut_compte: true,
      },
    });
    res.json(utilisateur);
  } catch (err) {
    next(err);
  }
}

// ============================================
// INVITATION
// ============================================

async function inviter(req, res, next) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ erreur: 'Email requis.' });
    }

    const dejaExistant = await prisma.utilisateur.findUnique({ where: { email } });
    if (dejaExistant) {
      return res.status(409).json({ erreur: 'Un compte existe déjà avec cet email.' });
    }

    // email_destinataire = l'email du NOUVEAU chef invité (jamais celui de l'inviteur).
    const token = genererTokenAleatoire();
    const date_expiration = new Date(Date.now() + DUREE_TOKEN_MINUTES * 60 * 1000);

    await prisma.token_Action.create({
      data: {
        token,
        type_action: 'invitation',
        email_destinataire: email,
        id_utilisateur_createur: req.utilisateur.id_utilisateur,
        date_expiration,
        statut: 'en_attente',
      },
    });

    await envoyerInvitation(email, token);

    res.status(201).json({ message: `Invitation envoyée à ${email}.` });
  } catch (err) {
    next(err);
  }
}

// Récupère un token d'action "en_attente" et non expiré, ou lève une erreur adaptée.
async function recupererTokenInvitationValide(token) {
  const tokenAction = await prisma.token_Action.findUnique({ where: { token } });

  if (!tokenAction || tokenAction.type_action !== 'invitation') {
    return { erreur: "Code d'invitation invalide." };
  }

  if (tokenAction.statut !== 'en_attente') {
    return { erreur: "Ce code d'invitation a déjà été utilisé ou a expiré." };
  }

  if (tokenAction.date_expiration < new Date()) {
    await prisma.token_Action.update({
      where: { id_token: tokenAction.id_token },
      data: { statut: 'expiree' },
    });
    return { erreur: "Ce code d'invitation a expiré." };
  }

  return { tokenAction };
}

// ============================================
// ÉTAPE 2 : VÉRIFICATION DE L'EMAIL PAR CODE
// ============================================

// Envoie (ou renvoie) un code à 4 chiffres à l'email du nouveau chef.
async function envoyerCodeVerificationInscription(req, res, next) {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ erreur: 'Token requis.' });
    }

    const { tokenAction, erreur } = await recupererTokenInvitationValide(token);
    if (erreur) {
      return res.status(400).json({ erreur });
    }

    const code = String(Math.floor(1000 + Math.random() * 9000));
    const codeHache = await hacherPin(code);

    // Le code expire avant (ou en même temps que) le token d'invitation lui-même.
    const expirationCode = new Date(Date.now() + DUREE_CODE_MINUTES * 60 * 1000);
    const code_expiration = expirationCode < tokenAction.date_expiration
      ? expirationCode
      : tokenAction.date_expiration;

    await prisma.token_Action.update({
      where: { id_token: tokenAction.id_token },
      data: {
        code_verification: codeHache,
        code_expiration,
        email_verifie: false,
      },
    });

    await envoyerCodeVerification(tokenAction.email_destinataire, code);

    res.json({ message: 'Un code de vérification a été envoyé à votre email.' });
  } catch (err) {
    next(err);
  }
}

// Vérifie le code à 4 chiffres saisi par l'utilisateur.
async function verifierCodeInscription(req, res, next) {
  try {
    const { token, code } = req.body;

    if (!token || !code) {
      return res.status(400).json({ erreur: 'token et code sont requis.' });
    }

    const { tokenAction, erreur } = await recupererTokenInvitationValide(token);
    if (erreur) {
      return res.status(400).json({ erreur });
    }

    if (!tokenAction.code_verification || !tokenAction.code_expiration) {
      return res.status(400).json({ erreur: "Aucun code n'a été envoyé. Veuillez en demander un nouveau." });
    }

    if (tokenAction.code_expiration < new Date()) {
      return res.status(400).json({ erreur: 'Ce code a expiré. Veuillez en demander un nouveau.' });
    }

    const codeValide = await verifierPin(code, tokenAction.code_verification);
    if (!codeValide) {
      return res.status(400).json({ erreur: 'Code incorrect.' });
    }

    await prisma.token_Action.update({
      where: { id_token: tokenAction.id_token },
      data: { email_verifie: true },
    });

    res.json({ message: 'Email vérifié avec succès.' });
  } catch (err) {
    next(err);
  }
}

// ============================================
// ÉTAPE 3 : CRÉATION DU COMPTE (code PIN)
// ============================================
async function inscription(req, res, next) {
  try {
    const { token, nom, prenom, numero, code_pin } = req.body;

    if (!token || !nom || !prenom || !code_pin) {
      return res.status(400).json({ erreur: 'token, nom, prenom et code_pin sont requis.' });
    }

    const { tokenAction, erreur } = await recupererTokenInvitationValide(token);
    if (erreur) {
      return res.status(400).json({ erreur });
    }

    const role = await prisma.role.findUnique({ where: { nom_role: 'Chef' } });
    const pinHache = await hacherPin(code_pin);

    const nouvelUtilisateur = await prisma.utilisateur.create({
      data: {
        nom,
        prenom,
        numero: numero ? '+261' + numero : null,
        email: tokenAction.email_destinataire,
        code_pin: pinHache,
        id_role: role.id_role,
      },
    });

    await prisma.token_Action.update({
      where: { id_token: tokenAction.id_token },
      data: { statut: 'utilisee', id_utilisateur: nouvelUtilisateur.id_utilisateur },
    });

    const tokenSession = genererTokenSession(nouvelUtilisateur);

    res.status(201).json({
      token: tokenSession,
      utilisateur: {
        id_utilisateur: nouvelUtilisateur.id_utilisateur,
        nom: nouvelUtilisateur.nom,
        prenom: nouvelUtilisateur.prenom,
        email: nouvelUtilisateur.email,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ============================================
// RÉINITIALISATION DU PIN
// ============================================

async function demanderReinitialisationPin(req, res, next) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ erreur: 'Email requis.' });
    }

    const utilisateur = await prisma.utilisateur.findUnique({ where: { email } });

    // Réponse volontairement identique que le compte existe ou non,
    // pour ne pas révéler quels emails sont enregistrés.
    if (utilisateur) {
      const token = genererTokenAleatoire();
      const date_expiration = new Date(Date.now() + DUREE_TOKEN_MINUTES * 60 * 1000);

      await prisma.token_Action.create({
        data: {
          token,
          type_action: 'reinitialisation_pin',
          id_utilisateur: utilisateur.id_utilisateur,
          date_expiration,
          statut: 'en_attente',
        },
      });

      await envoyerReinitialisationPin(email, token);
    }

    res.json({ message: 'Si ce compte existe, un code de réinitialisation a été envoyé.' });
  } catch (err) {
    next(err);
  }
}

async function reinitialiserPin(req, res, next) {
  try {
    const { token, nouveau_pin } = req.body;

    if (!token || !nouveau_pin) {
      return res.status(400).json({ erreur: 'token et nouveau_pin sont requis.' });
    }

    const tokenAction = await prisma.token_Action.findUnique({ where: { token } });

    if (!tokenAction || tokenAction.type_action !== 'reinitialisation_pin') {
      return res.status(400).json({ erreur: 'Code de réinitialisation invalide.' });
    }

    if (tokenAction.statut !== 'en_attente') {
      return res.status(400).json({ erreur: 'Ce code a déjà été utilisé ou a expiré.' });
    }

    if (tokenAction.date_expiration < new Date()) {
      await prisma.token_Action.update({
        where: { id_token: tokenAction.id_token },
        data: { statut: 'expiree' },
      });
      return res.status(400).json({ erreur: 'Ce code a expiré.' });
    }

    const pinHache = await hacherPin(nouveau_pin);

    await prisma.utilisateur.update({
      where: { id_utilisateur: tokenAction.id_utilisateur },
      data: { code_pin: pinHache },
    });

    await prisma.token_Action.update({
      where: { id_token: tokenAction.id_token },
      data: { statut: 'utilisee' },
    });

    res.json({ message: 'PIN réinitialisé avec succès.' });
  } catch (err) {
    next(err);
  }
}

async function infoToken(req, res, next) {
  try {
    const { token } = req.params;
    const tokenAction = await prisma.token_Action.findUnique({ where: { token } });

    if (!tokenAction) {
      return res.status(404).json({ erreur: 'Lien invalide.' });
    }

    if (tokenAction.date_expiration < new Date() && tokenAction.statut === 'en_attente') {
      await prisma.token_Action.update({
        where: { id_token: tokenAction.id_token },
        data: { statut: 'expiree' },
      });
      return res.status(400).json({ erreur: 'Ce lien a expiré.' });
    }

    if (tokenAction.statut !== 'en_attente') {
      return res.status(400).json({ erreur: 'Ce lien a déjà été utilisé ou a expiré.' });
    }

    let email = tokenAction.email_destinataire;
    if (!email && tokenAction.id_utilisateur) {
      const utilisateur = await prisma.utilisateur.findUnique({ where: { id_utilisateur: tokenAction.id_utilisateur } });
      email = utilisateur?.email;
    }

    res.json({ type_action: tokenAction.type_action, email });
  } catch (err) {
    next(err);
  }
}
async function verifierNumero(req, res, next) {
  try {
    const { numero } = req.query;

    if (!numero || numero.trim().length < 10) {
      return res.json({ disponible: null }); // pas encore assez de chiffres pour juger
    }

    const existant = await prisma.utilisateur.findUnique({ where: { numero } });
    res.json({ disponible: !existant });
  } catch (err) {
    next(err);
  }
}
module.exports = {
  login,
  moi,
  inviter,

  inscription,
  demanderReinitialisationPin,
  reinitialiserPin,
  infoToken,
  verifierNumero,
};
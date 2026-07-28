// ============================================
// Schéma Prisma - Gestion des chansons de chorale
// ============================================

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
}

// ============================================
// RÉPERTOIRE
// ============================================

model Auteur {
  id_auteur Int @id @default(autoincrement())
  nom       String
  prenom    String?

  chansons_auteur      Chant[] @relation("Auteur")
  chansons_compositeur Chant[] @relation("Compositeur")
}

model Chant {
  id_chant   Int      @id @default(autoincrement())
  titre      String
  tonalite   String?
  date_ajout DateTime @default(now())

  id_auteur Int?
  auteur    Auteur? @relation("Auteur", fields: [id_auteur], references: [id_auteur])

  id_compositeur Int?
  compositeur    Auteur? @relation("Compositeur", fields: [id_compositeur], references: [id_auteur])

  categories      Chant_Categorie[]
  paroles         Parole[]
  fichiers        Fichier[]
  playlist_chants Playlist_Chant[]
}

model Categorie {
  id_categorie   Int    @id @default(autoincrement())
  nom            String
  type_categorie String // "Usage", "Genre", "Style", etc.

  chants Chant_Categorie[]
}

model Chant_Categorie {
  id_chant     Int
  id_categorie Int

  chant     Chant     @relation(fields: [id_chant], references: [id_chant], onDelete: Cascade)
  categorie Categorie @relation(fields: [id_categorie], references: [id_categorie], onDelete: Cascade)

  @@id([id_chant, id_categorie])
}

enum TypeSection {
  couplet
  refrain
  pont
}

model Parole {
  id_parole    Int         @id @default(autoincrement())
  id_chant     Int
  chant        Chant       @relation(fields: [id_chant], references: [id_chant], onDelete: Cascade)
  type_section TypeSection
  numero_ordre Int
  texte        String
}

enum TypeFichier {
  partition_solfege
  vocal
  playback
  parole_texte
}

enum Pupitre {
  soprano
  alto
  tenor
  basse
  toutes_voix
}

model Fichier {
  id_fichier    Int         @id @default(autoincrement())
  id_chant      Int
  chant         Chant       @relation(fields: [id_chant], references: [id_chant], onDelete: Cascade)
  type_fichier  TypeFichier
  pupitre       Pupitre? // pertinent surtout pour partition_solfege
  nom_fichier   String
  chemin_ou_url String
  date_upload   DateTime    @default(now())

  playlist_chants Playlist_Chant[]
}

// ============================================
// PLAYLISTS
// ============================================

model Playlist {
  id_playlist        Int       @id @default(autoincrement())
  nom                String
  type_evenement     String? // texte libre, saisi par l'utilisateur
  date_evenement     DateTime?
  date_creation      DateTime  @default(now())

  // Hiérarchie infinie (auto-référence)
  id_playlist_parent Int?
  parent             Playlist?  @relation("PlaylistHierarchie", fields: [id_playlist_parent], references: [id_playlist])
  enfants            Playlist[] @relation("PlaylistHierarchie")

  // Créateur (chef uniquement)
  id_createur Int
  createur    Utilisateur @relation(fields: [id_createur], references: [id_utilisateur])

  chants Playlist_Chant[]
}

model Playlist_Chant {
  id_playlist_chant Int @id @default(autoincrement())

  id_playlist Int
  playlist    Playlist @relation(fields: [id_playlist], references: [id_playlist], onDelete: Cascade)

  id_chant Int
  chant    Chant @relation(fields: [id_chant], references: [id_chant], onDelete: Cascade)

  ordre_passage Int

  id_fichier Int
  fichier    Fichier @relation(fields: [id_fichier], references: [id_fichier])

  @@unique([id_playlist, id_chant]) // un chant ne peut pas se répéter dans la même playlist
}

// ============================================
// UTILISATEURS & SÉCURITÉ
// ============================================

model Role {
  id_role  Int    @id @default(autoincrement())
  nom_role String @unique // "Chef", etc.

  utilisateurs Utilisateur[]
}

enum StatutCompte {
  actif
  desactive
}

model Utilisateur {
  id_utilisateur Int          @id @default(autoincrement())
  nom            String
  prenom         String
  numero         String?
  email          String       @unique
  code_pin       String // haché (bcrypt/argon2), jamais en clair
  date_creation  DateTime     @default(now())
  statut_compte  StatutCompte @default(actif)

  id_role Int
  role    Role @relation(fields: [id_role], references: [id_role])

  playlists_creees Playlist[]

  tokens_recus Token_Action[] @relation("TokenUtilisateur")
  tokens_crees Token_Action[] @relation("TokenCreateur")
}

enum TypeAction {
  invitation
  reinitialisation_pin
}

enum StatutToken {
  en_attente
  utilisee
  expiree
}

model Token_Action {
  id_token    Int        @id @default(autoincrement())
  token       String     @unique
  type_action TypeAction

  // Utilisateur concerné (rempli après création de compte pour une invitation,
  // ou existant pour une réinitialisation de PIN)
  id_utilisateur Int?
  utilisateur    Utilisateur? @relation("TokenUtilisateur", fields: [id_utilisateur], references: [id_utilisateur])

  email_destinataire String? // utile surtout pour l'invitation, avant création du compte

  id_utilisateur_createur Int?
  utilisateur_createur    Utilisateur? @relation("TokenCreateur", fields: [id_utilisateur_createur], references: [id_utilisateur])

  date_creation   DateTime    @default(now())
  date_expiration DateTime // date_creation + 10 minutes
  statut          StatutToken @default(en_attente)
}

const prisma = require('../src/config/prisma');
const { hacherPin } = require('../src/utils/hash');

async function main() {
  const role = await prisma.role.upsert({
    where: { nom_role: 'Chef' },
    update: {},
    create: { nom_role: 'Chef' },
  });

  const pinHache = await hacherPin('1234');

  const chef = await prisma.utilisateur.upsert({
    where: { email: 'chef@test.com' },
    update: {},
    create: {
      nom: 'Test',
      prenom: 'Chef',
      email: 'chef@test.com',
      code_pin: pinHache,
      id_role: role.id_role,
    },
  });

  console.log('Chef de test créé :', chef.email, '(PIN : 1234)');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());



require('dotenv').config();

const requiredVars = ['DATABASE_URL', 'JWT_SECRET', 'PORT'];

for (const key of requiredVars) {
  if (!process.env[key]) {
    throw new Error(`Variable d'environnement manquante : ${key}`);
  }
}

module.exports = {
  port: process.env.PORT,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
};

const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
require('dotenv').config();

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

module.exports = prisma;


const prisma = require('../config/prisma');
const { verifierPin, hacherPin } = require('../utils/hash');
const { genererTokenSession } = require('../services/token.service');
const genererTokenAleatoire = require('../utils/tokenAleatoire');
const { envoyerInvitation, envoyerReinitialisationPin } = require('../services/email.service');

const DUREE_TOKEN_MINUTES = 10;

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

async function inscription(req, res, next) {
  try {
    const { token, nom, prenom, numero, code_pin } = req.body;

    if (!token || !nom || !prenom || !code_pin) {
      return res.status(400).json({ erreur: 'token, nom, prenom et code_pin sont requis.' });
    }

    const tokenAction = await prisma.token_Action.findUnique({ where: { token } });

    if (!tokenAction || tokenAction.type_action !== 'invitation') {
      return res.status(400).json({ erreur: "Code d'invitation invalide." });
    }

    if (tokenAction.statut !== 'en_attente') {
      return res.status(400).json({ erreur: "Ce code d'invitation a déjà été utilisé ou a expiré." });
    }

    if (tokenAction.date_expiration < new Date()) {
      await prisma.token_Action.update({
        where: { id_token: tokenAction.id_token },
        data: { statut: 'expiree' },
      });
      return res.status(400).json({ erreur: "Ce code d'invitation a expiré." });
    }

    const role = await prisma.role.findUnique({ where: { nom_role: 'Chef' } });
    const pinHache = await hacherPin(code_pin);

    const nouvelUtilisateur = await prisma.utilisateur.create({
      data: {
        nom,
        prenom,
        numero: numero || null,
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

module.exports = {
  login,
  moi,
  inviter,
  inscription,
  demanderReinitialisationPin,
  reinitialiserPin,
};

const prisma = require('../config/prisma');

async function creer(req, res, next) {
  try {
    const { nom, type_categorie } = req.body;

    if (!nom || !type_categorie) {
      return res.status(400).json({ erreur: 'nom et type_categorie sont requis.' });
    }

    const categorie = await prisma.categorie.create({
      data: { nom, type_categorie },
    });

    res.status(201).json(categorie);
  } catch (err) {
    next(err);
  }
}

async function lister(req, res, next) {
  try {
    const { type_categorie } = req.query;

    const where = type_categorie ? { type_categorie } : {};

    const categories = await prisma.categorie.findMany({
      where,
      orderBy: [{ type_categorie: 'asc' }, { nom: 'asc' }],
    });

    res.json(categories);
  } catch (err) {
    next(err);
  }
}

async function modifier(req, res, next) {
  try {
    const id_categorie = Number(req.params.id);
    const { nom, type_categorie } = req.body;

    const categorie = await prisma.categorie.update({
      where: { id_categorie },
      data: {
        ...(nom !== undefined && { nom }),
        ...(type_categorie !== undefined && { type_categorie }),
      },
    });

    res.json(categorie);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Catégorie introuvable.' });
    }
    next(err);
  }
}

async function supprimer(req, res, next) {
  try {
    const id_categorie = Number(req.params.id);

    await prisma.categorie.delete({ where: { id_categorie } });

    res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Catégorie introuvable.' });
    }
    next(err);
  }
}

async function associerAChant(req, res, next) {
  try {
    const id_chant = Number(req.params.id_chant);
    const { id_categorie } = req.body;

    if (!id_categorie) {
      return res.status(400).json({ erreur: 'id_categorie requis.' });
    }

    const association = await prisma.chant_Categorie.create({
      data: { id_chant, id_categorie: Number(id_categorie) },
      include: { categorie: true },
    });

    res.status(201).json(association);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ erreur: 'Cette catégorie est déjà associée à ce chant.' });
    }
    next(err);
  }
}

async function dissocierDeChant(req, res, next) {
  try {
    const id_chant = Number(req.params.id_chant);
    const id_categorie = Number(req.params.id_categorie);

    await prisma.chant_Categorie.delete({
      where: { id_chant_id_categorie: { id_chant, id_categorie } },
    });

    res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Association introuvable.' });
    }
    next(err);
  }
}

module.exports = { creer, lister, modifier, supprimer, associerAChant, dissocierDeChant };


const prisma = require('../config/prisma');
const mappingChamps = require('../utils/mappingFichiersChant');

async function creer(req, res, next) {
  try {
    const { titre, tonalite, id_auteur, id_compositeur } = req.body;

    if (!titre) {
      return res.status(400).json({ erreur: 'Le titre est requis.' });
    }

    const chant = await prisma.chant.create({
      data: {
        titre,
        tonalite: tonalite || null,
        id_auteur: id_auteur || null,
        id_compositeur: id_compositeur || null,
      },
    });

    res.status(201).json(chant);
  } catch (err) {
    next(err);
  }
}

async function creerAvecFichiers(req, res, next) {
  try {
    const { titre, tonalite, id_auteur, id_compositeur } = req.body;

    if (!titre) {
      return res.status(400).json({ erreur: 'Le titre est requis.' });
    }

    const chant = await prisma.chant.create({
      data: {
        titre,
        tonalite: tonalite || null,
        id_auteur: id_auteur ? Number(id_auteur) : null,
        id_compositeur: id_compositeur ? Number(id_compositeur) : null,
      },
    });

    const fichiersCrees = [];

    for (const [champ, info] of Object.entries(mappingChamps)) {
      const recu = req.files?.[champ]?.[0];
      if (recu) {
        const fichier = await prisma.fichier.create({
          data: {
            id_chant: chant.id_chant,
            type_fichier: info.type_fichier,
            pupitre: info.pupitre,
            nom_fichier: recu.originalname,
            chemin_ou_url: recu.filename,
          },
        });
        fichiersCrees.push(fichier);
      }
    }

    res.status(201).json({ ...chant, fichiers: fichiersCrees });
  } catch (err) {
    next(err);
  }
}

async function lister(req, res, next) {
  try {
    const chants = await prisma.chant.findMany({
      include: {
        auteur: true,
        compositeur: true,
      },
      orderBy: { titre: 'asc' },
    });

    res.json(chants);
  } catch (err) {
    next(err);
  }
}

async function obtenirParId(req, res, next) {
  try {
    const id_chant = Number(req.params.id);

    const chant = await prisma.chant.findUnique({
      where: { id_chant },
      include: {
        auteur: true,
        compositeur: true,
        categories: { include: { categorie: true } },
        paroles: true,
        fichiers: true,
      },
    });

    if (!chant) {
      return res.status(404).json({ erreur: 'Chant introuvable.' });
    }

    res.json(chant);
  } catch (err) {
    next(err);
  }
}

async function modifier(req, res, next) {
  try {
    const id_chant = Number(req.params.id);
    const { titre, tonalite, id_auteur, id_compositeur } = req.body;

    const chant = await prisma.chant.update({
      where: { id_chant },
      data: {
        ...(titre !== undefined && { titre }),
        ...(tonalite !== undefined && { tonalite }),
        ...(id_auteur !== undefined && { id_auteur }),
        ...(id_compositeur !== undefined && { id_compositeur }),
      },
    });

    res.json(chant);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Chant introuvable.' });
    }
    next(err);
  }
}

async function supprimer(req, res, next) {
  try {
    const id_chant = Number(req.params.id);

    await prisma.chant.delete({ where: { id_chant } });

    res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Chant introuvable.' });
    }
    next(err);
  }
}

module.exports = { creer, lister, obtenirParId, modifier, supprimer, creerAvecFichiers };

const path = require('path');
const fs = require('fs');
const prisma = require('../config/prisma');

async function ajouter(req, res, next) {
  try {
    const id_chant = Number(req.params.id_chant);
    const { type_fichier, pupitre } = req.body;

    if (!req.file) {
      return res.status(400).json({ erreur: 'Aucun fichier reçu.' });
    }

    if (!type_fichier) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ erreur: 'Le type_fichier est requis.' });
    }

    const chant = await prisma.chant.findUnique({ where: { id_chant } });
    if (!chant) {
      fs.unlink(req.file.path, () => {});
      return res.status(404).json({ erreur: 'Chant introuvable.' });
    }

    const fichier = await prisma.fichier.create({
      data: {
        id_chant,
        type_fichier,
        pupitre: pupitre || null,
        nom_fichier: req.file.originalname,
        chemin_ou_url: req.file.filename,
      },
    });

    res.status(201).json(fichier);
  } catch (err) {
    next(err);
  }
}

async function listerParChant(req, res, next) {
  try {
    const id_chant = Number(req.params.id_chant);
    const fichiers = await prisma.fichier.findMany({ where: { id_chant } });
    res.json(fichiers);
  } catch (err) {
    next(err);
  }
}

async function supprimer(req, res, next) {
  try {
    const id_fichier = Number(req.params.id);

    const fichier = await prisma.fichier.findUnique({ where: { id_fichier } });
    if (!fichier) {
      return res.status(404).json({ erreur: 'Fichier introuvable.' });
    }

    await prisma.fichier.delete({ where: { id_fichier } });

    const cheminComplet = path.join(__dirname, '../../uploads', fichier.chemin_ou_url);
    fs.unlink(cheminComplet, (err) => {
      if (err) console.error('Erreur suppression fichier physique:', err.message);
    });

    res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Fichier introuvable.' });
    }
    next(err);
  }
}

module.exports = { ajouter, listerParChant, supprimer };


const prisma = require('../config/prisma');

async function creer(req, res, next) {
  try {
    const { nom, type_evenement, date_evenement, id_playlist_parent } = req.body;

    if (!nom) {
      return res.status(400).json({ erreur: 'Le nom est requis.' });
    }

    const playlist = await prisma.playlist.create({
      data: {
        nom,
        type_evenement: type_evenement || null,
        date_evenement: date_evenement ? new Date(date_evenement) : null,
        id_playlist_parent: id_playlist_parent ? Number(id_playlist_parent) : null,
        id_createur: req.utilisateur.id_utilisateur,
      },
    });

    res.status(201).json(playlist);
  } catch (err) {
    next(err);
  }
}

async function lister(req, res, next) {
  try {
    const { id_playlist_parent } = req.query;

    const where = id_playlist_parent !== undefined
      ? { id_playlist_parent: id_playlist_parent === 'null' ? null : Number(id_playlist_parent) }
      : {};

    const playlists = await prisma.playlist.findMany({
      where,
      include: {
        createur: { select: { id_utilisateur: true, nom: true, prenom: true } },
        enfants: true,
      },
      orderBy: { date_creation: 'desc' },
    });

    res.json(playlists);
  } catch (err) {
    next(err);
  }
}

async function obtenirParId(req, res, next) {
  try {
    const id_playlist = Number(req.params.id);

    const playlist = await prisma.playlist.findUnique({
      where: { id_playlist },
      include: {
        createur: { select: { id_utilisateur: true, nom: true, prenom: true } },
        parent: true,
        enfants: true,
        chants: {
          include: {
            chant: true,
            fichier: true,
          },
          orderBy: { ordre_passage: 'asc' },
        },
      },
    });

    if (!playlist) {
      return res.status(404).json({ erreur: 'Playlist introuvable.' });
    }

    res.json(playlist);
  } catch (err) {
    next(err);
  }
}

async function modifier(req, res, next) {
  try {
    const id_playlist = Number(req.params.id);
    const { nom, type_evenement, date_evenement, id_playlist_parent } = req.body;

    const playlist = await prisma.playlist.update({
      where: { id_playlist },
      data: {
        ...(nom !== undefined && { nom }),
        ...(type_evenement !== undefined && { type_evenement }),
        ...(date_evenement !== undefined && { date_evenement: date_evenement ? new Date(date_evenement) : null }),
        ...(id_playlist_parent !== undefined && { id_playlist_parent: id_playlist_parent ? Number(id_playlist_parent) : null }),
      },
    });

    res.json(playlist);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Playlist introuvable.' });
    }
    next(err);
  }
}

async function supprimer(req, res, next) {
  try {
    const id_playlist = Number(req.params.id);

    await prisma.playlist.delete({ where: { id_playlist } });

    res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Playlist introuvable.' });
    }
    next(err);
  }
}

async function ajouterChant(req, res, next) {
  try {
    const id_playlist = Number(req.params.id);
    const { id_chant, ordre_passage, id_fichier } = req.body;

    if (!id_chant || ordre_passage === undefined || !id_fichier) {
      return res.status(400).json({ erreur: 'id_chant, ordre_passage et id_fichier sont requis.' });
    }

    const playlistChant = await prisma.playlist_Chant.create({
      data: {
        id_playlist,
        id_chant: Number(id_chant),
        ordre_passage: Number(ordre_passage),
        id_fichier: Number(id_fichier),
      },
      include: { chant: true, fichier: true },
    });

    res.status(201).json(playlistChant);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ erreur: 'Ce chant est déjà dans cette playlist.' });
    }
    next(err);
  }
}

async function retirerChant(req, res, next) {
  try {
    const id_playlist_chant = Number(req.params.id_playlist_chant);

    await prisma.playlist_Chant.delete({ where: { id_playlist_chant } });

    res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ erreur: 'Chant introuvable dans cette playlist.' });
    }
    next(err);
  }
}

module.exports = { creer, lister, obtenirParId, modifier, supprimer, ajouterChant, retirerChant };


const { verifierTokenSession } = require('../services/token.service');

function authChef(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Token manquant ou mal formé.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = verifierTokenSession(token);
    req.utilisateur = payload;
    next();
  } catch (err) {
    return res.status(401).json({ erreur: 'Token invalide ou expiré.' });
  }
}

module.exports = authChef;


function erreurMiddleware(err, req, res, next) {
  console.error(err);
  const statut = err.statut || 500;
  res.status(statut).json({ erreur: err.message || 'Erreur interne du serveur.' });
}

module.exports = erreurMiddleware;

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mappingChamps = require('../utils/mappingFichiersChant');

const dossierUploads = path.join(__dirname, '../../uploads');
if (!fs.existsSync(dossierUploads)) {
  fs.mkdirSync(dossierUploads, { recursive: true });
}

const stockage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dossierUploads),
  filename: (req, file, cb) => {
    const suffixeUnique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, suffixeUnique + path.extname(file.originalname));
  },
});

const typesAutorises = {
  'application/pdf': true,
  'audio/mpeg': true,
  'audio/mp3': true,
};

function filtreFichier(req, file, cb) {
  if (typesAutorises[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error('Type de fichier non autorisé. Seuls les PDF et MP3 sont acceptés.'));
  }
}

const upload = multer({
  storage: stockage,
  fileFilter: filtreFichier,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 Mo max
});

// Pour l'ajout d'un seul fichier après coup (déjà utilisé sur /api/fichiers)
const uploadUnFichier = upload.single('fichier');

// Pour la création d'un chant avec plusieurs fichiers en une seule requête
const champsAttendus = Object.keys(mappingChamps).map((nom) => ({ name: nom, maxCount: 1 }));
const uploadFichiersChant = upload.fields(champsAttendus);

module.exports = { uploadUnFichier, uploadFichiersChant };

const prisma = require('../config/prisma');
const { verifierPin } = require('../utils/hash');

async function verifPin(req, res, next) {
  try {
    const { code_pin } = req.body;

    if (!code_pin) {
      return res.status(400).json({ erreur: 'Code PIN requis pour cette action.' });
    }

    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id_utilisateur: req.utilisateur.id_utilisateur },
    });

    if (!utilisateur) {
      return res.status(401).json({ erreur: 'Utilisateur introuvable.' });
    }

    const pinValide = await verifierPin(code_pin, utilisateur.code_pin);

    if (!pinValide) {
      return res.status(403).json({ erreur: 'Code PIN incorrect.' });
    }

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = verifPin;

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');

router.post('/login', authController.login);
router.get('/moi', authChef, authController.moi);

router.post('/invitation', authChef, verifPin, authController.inviter);
router.post('/inscription', authController.inscription);

router.post('/mot-de-passe-oublie', authController.demanderReinitialisationPin);
router.post('/reinitialiser-pin', authController.reinitialiserPin);

module.exports = router;

const express = require('express');
const router = express.Router();
const categorieController = require('../controllers/categorie.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');

router.get('/', authChef, categorieController.lister);
router.post('/', authChef, verifPin, categorieController.creer);
router.put('/:id', authChef, verifPin, categorieController.modifier);
router.delete('/:id', authChef, verifPin, categorieController.supprimer);

router.post('/chants/:id_chant', authChef, verifPin, categorieController.associerAChant);
router.delete('/chants/:id_chant/:id_categorie', authChef, verifPin, categorieController.dissocierDeChant);

module.exports = router;

const express = require('express');
const router = express.Router();
const chantController = require('../controllers/chant.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');
const { uploadFichiersChant } = require('../middlewares/upload.middleware');

router.get('/', authChef, chantController.lister);
router.get('/:id', authChef, chantController.obtenirParId);
router.post('/', authChef, uploadFichiersChant, verifPin, chantController.creerAvecFichiers);
router.put('/:id', authChef, verifPin, chantController.modifier);
router.delete('/:id', authChef, verifPin, chantController.supprimer);

module.exports = router;

const express = require('express');
const router = express.Router();
const fichierController = require('../controllers/fichier.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');
const { uploadUnFichier } = require('../middlewares/upload.middleware');

router.post('/chants/:id_chant', authChef, uploadUnFichier, verifPin, fichierController.ajouter);
router.get('/chants/:id_chant', authChef, fichierController.listerParChant);
router.delete('/:id', authChef, verifPin, fichierController.supprimer);

module.exports = router;

const express = require('express');
const router = express.Router();
const playlistController = require('../controllers/playlist.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');

router.get('/', authChef, playlistController.lister);
router.get('/:id', authChef, playlistController.obtenirParId);
router.post('/', authChef, verifPin, playlistController.creer);
router.put('/:id', authChef, verifPin, playlistController.modifier);
router.delete('/:id', authChef, verifPin, playlistController.supprimer);

router.post('/:id/chants', authChef, verifPin, playlistController.ajouterChant);
router.delete('/:id/chants/:id_playlist_chant', authChef, verifPin, playlistController.retirerChant);

module.exports = router;

const express = require('express');
const router = express.Router();
const authRoutes = require('./auth.routes');
const chantRoutes = require('./chant.routes');
const fichierRoutes = require('./fichier.routes');
const playlistRoutes = require('./playlist.routes');
const categorieRoutes = require('./categorie.routes');

router.use('/auth', authRoutes);
router.use('/chants', chantRoutes);
router.use('/fichiers', fichierRoutes);
router.use('/playlists', playlistRoutes);
router.use('/categories', categorieRoutes);

module.exports = router;

const nodemailer = require('nodemailer');

let transporteur;

function getTransporteur() {
  if (!transporteur) {
    transporteur = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      auth: process.env.EMAIL_USER
        ? { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        : undefined,
    });
  }
  return transporteur;
}

async function envoyerEmail({ to, subject, text }) {
  if (!process.env.EMAIL_HOST) {
    console.log('--- EMAIL (mode test, EMAIL_HOST non configuré) ---');
    console.log('À:', to);
    console.log('Sujet:', subject);
    console.log(text);
    console.log('----------------------------------------------------');
    return;
  }

  await getTransporteur().sendMail({ from: process.env.EMAIL_USER, to, subject, text });
}

async function envoyerInvitation(email, token) {
  await envoyerEmail({
    to: email,
    subject: 'Invitation - Application Chants',
    text: `Vous avez été invité(e) à rejoindre l'application. Voici votre code d'invitation :\n\n${token}\n\nCe code expire dans 10 minutes.`,
  });
}

async function envoyerReinitialisationPin(email, token) {
  await envoyerEmail({
    to: email,
    subject: 'Réinitialisation de votre code PIN',
    text: `Voici votre code de réinitialisation :\n\n${token}\n\nCe code expire dans 10 minutes.`,
  });
}

module.exports = { envoyerInvitation, envoyerReinitialisationPin };

const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

function genererTokenSession(utilisateur) {
  return jwt.sign(
    {
      id_utilisateur: utilisateur.id_utilisateur,
      email: utilisateur.email,
      id_role: utilisateur.id_role,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
}

function verifierTokenSession(token) {
  return jwt.verify(token, jwtSecret);
}

module.exports = { genererTokenSession, verifierTokenSession };


const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

async function hacherPin(pin) {
  return bcrypt.hash(pin, SALT_ROUNDS);
}

async function verifierPin(pin, pinHache) {
  return bcrypt.compare(pin, pinHache);
}

module.exports = { hacherPin, verifierPin };


const mappingChamps = {
  partition_solfege: { type_fichier: 'partition_solfege', pupitre: null },
  playback:          { type_fichier: 'playback', pupitre: null },
  vocal:             { type_fichier: 'vocal', pupitre: null },
  parole_texte:      { type_fichier: 'parole_texte', pupitre: null },
};

module.exports = mappingChamps;


const crypto = require('crypto');

function genererTokenAleatoire() {
  return crypto.randomBytes(32).toString('hex');
}

module.exports = genererTokenAleatoire;

const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const erreurMiddleware = require('./middlewares/erreur.middleware');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', routes);

app.use(erreurMiddleware);

module.exports = app;

const app = require('./app');
const { port } = require('./config/env');

app.listen(port, () => {
  console.log(`Serveur démarré sur http://localhost:${port}`);
});

DATABASE_URL="postgresql://sjm:sjmpassword@localhost:5432/sjm_db?schema=public"

JWT_SECRET="33cccfe8de031752184cd26507b78be328cb70b54bb92e7e577c8a3134453bc3"
JWT_EXPIRES_IN="7d"

PORT=3000
NODE_ENV=development

import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
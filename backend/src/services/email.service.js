const nodemailer = require('nodemailer');

let transporteur;

function getTransporteur() {
  if (!transporteur) {
    transporteur = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: false,
      requireTLS: true,
      auth: process.env.EMAIL_USER
        ? { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        : undefined,
    });
  }
  return transporteur;
}

// ============================================
// GABARIT HTML COMMUN — même identité visuelle que les pages web
// (Baloo 2 / Poppins, navy #201F3E, vert #2FBE87, fond crème)
// ============================================

const COULEURS = {
  cream: '#EEEDF0',
  navy: '#201F3E',
  white: '#FFFFFF',
  grisTexte: '#7A7A78',
  vert: '#2FBE87',
  vertFonce: '#24A874',
};

function gabaritEmail({ icone, titre, sousTitre, contenuHtml, bouton, mentionExpiration = true }) {
  const boutonHtml = bouton
    ? `
      <tr>
        <td align="center" style="padding-top:22px;">
          <a href="${bouton.lien}" target="_blank"
             style="display:inline-block; background:${COULEURS.vert}; color:#ffffff; text-decoration:none;
                    font-family:'Poppins', Arial, sans-serif; font-size:13px; font-weight:600;
                    padding:12px 34px; border-radius:999px;">
            ${bouton.texte}
          </a>
        </td>
      </tr>`
    : '';

  const piedExpiration = mentionExpiration
    ? `Ce lien expire dans 10 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.`
    : `Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${titre}</title>
</head>
<body style="margin:0; padding:0; background:${COULEURS.cream}; font-family:'Poppins', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COULEURS.cream}; padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:380px;" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="font-size:26px; padding-bottom:6px;">${icone}</td>
          </tr>
          <tr>
            <td align="center" style="font-family:'Baloo 2','Poppins',Arial,sans-serif; font-weight:700;
                       font-size:19px; color:${COULEURS.navy}; padding-bottom:4px;">
              ${titre}
            </td>
          </tr>
          <tr>
            <td align="center" style="font-size:12px; color:${COULEURS.grisTexte}; padding-bottom:18px;">
              ${sousTitre}
            </td>
          </tr>
          <tr>
            <td style="background:${COULEURS.white}; border-radius:4px; padding:24px 22px;
                       font-size:13px; color:${COULEURS.navy}; line-height:1.6;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr><td style="text-align:center;">${contenuHtml}</td></tr>
                ${boutonHtml}
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="font-size:10.5px; color:${COULEURS.grisTexte}; padding-top:18px;">
              ${piedExpiration}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function envoyerEmailHTML({ to, subject, html }) {
  if (!process.env.EMAIL_HOST) {
    console.log('--- EMAIL (mode test, EMAIL_HOST non configuré) ---');
    console.log('À:', to);
    console.log('Sujet:', subject);
    console.log(html);
    console.log('----------------------------------------------------');
    return;
  }

  await getTransporteur().sendMail({ from: process.env.EMAIL_USER, to, subject, html });
}

async function envoyerInvitation(email, token) {
  const lien = `${process.env.APP_URL}/inscription.html?token=${token}`;
  const html = gabaritEmail({
    icone: '👋',
    titre: 'Vous êtes invité(e) !',
    sousTitre: "Rejoignez l'application Chants",
    contenuHtml: `Un espace vous a été réservé en tant que Chef.<br>Cliquez sur le bouton ci-dessous pour créer votre compte.`,
    bouton: { lien, texte: 'Créer mon compte' },
  });

  await envoyerEmailHTML({ to: email, subject: 'Invitation - Application Chants', html });
}

async function envoyerReinitialisationPin(email, token) {
  const lien = `${process.env.APP_URL}/reinitialiser-pin.html?token=${token}`;
  const html = gabaritEmail({
    icone: '🔑',
    titre: 'Réinitialisation du PIN',
    sousTitre: 'Choisissez un nouveau code',
    contenuHtml: `Vous avez demandé à réinitialiser votre code PIN.<br>Cliquez sur le bouton ci-dessous pour en définir un nouveau.`,
    bouton: { lien, texte: 'Réinitialiser mon PIN' },
  });

  await envoyerEmailHTML({ to: email, subject: 'Réinitialisation de votre code PIN', html });
}

// ============================================
// Code de vérification d'email (étape 2 de l'inscription)
// ============================================
async function envoyerCodeVerification(email, code) {
  const html = gabaritEmail({
    icone: '✉️',
    titre: 'Vérifiez votre email',
    sousTitre: 'Voici votre code de vérification',
    mentionExpiration: false,
    contenuHtml: `
      <div style="margin:4px 0 14px;">
        <span style="display:inline-block; letter-spacing:10px; font-size:26px; font-weight:700;
                     color:${COULEURS.navy}; background:${COULEURS.cream}; padding:12px 18px; border-radius:10px;">
          ${code}
        </span>
      </div>
      Saisissez ce code dans l'application pour continuer votre inscription.<br>
      Il expire dans 5 minutes.
    `,
  });

  await envoyerEmailHTML({ to: email, subject: 'Votre code de vérification', html });
}

module.exports = {
  envoyerInvitation,
  envoyerReinitialisationPin,

};
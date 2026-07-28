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
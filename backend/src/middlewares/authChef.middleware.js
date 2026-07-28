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
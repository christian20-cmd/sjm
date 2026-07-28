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
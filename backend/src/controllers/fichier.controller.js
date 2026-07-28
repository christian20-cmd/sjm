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
async function telecharger(req, res, next) {
  try {
    const id_fichier = Number(req.params.id);
    const fichier = await prisma.fichier.findUnique({ where: { id_fichier } });

    if (!fichier) {
      return res.status(404).json({ erreur: 'Fichier introuvable.' });
    }

    const cheminComplet = path.join(__dirname, '../../uploads', fichier.chemin_ou_url);
    res.download(cheminComplet, fichier.nom_fichier);
  } catch (err) {
    next(err);
  }
}
module.exports = { ajouter, listerParChant, supprimer, telecharger };
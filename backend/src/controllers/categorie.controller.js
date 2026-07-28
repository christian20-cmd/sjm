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
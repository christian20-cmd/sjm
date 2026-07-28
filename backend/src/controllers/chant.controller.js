const prisma = require('../config/prisma');
const mappingChamps = require('../utils/mappingFichiersChant');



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

module.exports = { lister, obtenirParId, modifier, supprimer, creerAvecFichiers };
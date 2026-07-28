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
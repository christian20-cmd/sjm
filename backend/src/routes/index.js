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
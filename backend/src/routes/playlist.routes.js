const express = require('express');
const router = express.Router();
const playlistController = require('../controllers/playlist.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');

router.get('/', playlistController.lister);
router.get('/:id', playlistController.obtenirParId);
router.post('/', authChef, verifPin, playlistController.creer);
router.put('/:id', authChef, verifPin, playlistController.modifier);
router.delete('/:id', authChef, verifPin, playlistController.supprimer);

router.post('/:id/chants', authChef, verifPin, playlistController.ajouterChant);
router.delete('/:id/chants/:id_playlist_chant', authChef, verifPin, playlistController.retirerChant);

module.exports = router;
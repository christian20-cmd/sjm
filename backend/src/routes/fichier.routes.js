const express = require('express');
const router = express.Router();
const fichierController = require('../controllers/fichier.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');
const { uploadUnFichier } = require('../middlewares/upload.middleware');

router.post('/chants/:id_chant', authChef, uploadUnFichier, verifPin, fichierController.ajouter);
router.get('/chants/:id_chant', fichierController.listerParChant);
router.get('/:id/telecharger', fichierController.telecharger);
router.delete('/:id', authChef, verifPin, fichierController.supprimer);

module.exports = router;
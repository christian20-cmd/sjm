const express = require('express');
const router = express.Router();
const chantController = require('../controllers/chant.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');
const { uploadFichiersChant } = require('../middlewares/upload.middleware');

router.get('/', chantController.lister);
router.get('/:id', chantController.obtenirParId);
router.post('/', authChef, uploadFichiersChant, verifPin, chantController.creerAvecFichiers);
router.put('/:id', authChef, verifPin, chantController.modifier);
router.delete('/:id', authChef, verifPin, chantController.supprimer);

module.exports = router;
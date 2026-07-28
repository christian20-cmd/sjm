const express = require('express');
const router = express.Router();
const categorieController = require('../controllers/categorie.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');

router.get('/', categorieController.lister);
router.post('/', authChef, verifPin, categorieController.creer);
router.put('/:id', authChef, verifPin, categorieController.modifier);
router.delete('/:id', authChef, verifPin, categorieController.supprimer);

router.post('/chants/:id_chant', authChef, verifPin, categorieController.associerAChant);
router.delete('/chants/:id_chant/:id_categorie', authChef, verifPin, categorieController.dissocierDeChant);

module.exports = router;
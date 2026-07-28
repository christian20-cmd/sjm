const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authChef = require('../middlewares/authChef.middleware');
const verifPin = require('../middlewares/verifPin.middleware');

router.post('/login', authController.login);
router.get('/moi', authChef, authController.moi);

router.post('/invitation', authChef, verifPin, authController.inviter);
router.get('/token/:token', authController.infoToken);

router.post('/inscription', authController.inscription);

router.post('/mot-de-passe-oublie', authController.demanderReinitialisationPin);
router.post('/reinitialiser-pin', authController.reinitialiserPin);
router.get('/inscription/verifier-numero', authController.verifierNumero);

module.exports = router;
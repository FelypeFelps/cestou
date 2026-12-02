
const express = require('express');
const detalhesLojaController = require('../controllers/detalhesLojaController');

const router = express.Router();

router.get('/', detalhesLojaController.exibir);

module.exports = router;

const express = require('express');
const comparacaoController = require('../controllers/comparacaoController');

const router = express.Router();

router.get('/', comparacaoController.exibir);

module.exports = router;

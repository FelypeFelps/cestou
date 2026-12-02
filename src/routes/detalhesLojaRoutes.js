const express = require('express');
const detalhesLojaController = require('../controllers/detalhesLojaController');

const router = express.Router();

router.get('/', detalhesLojaController.redirecionar);
router.get('/:id', detalhesLojaController.exibir);

module.exports = router;

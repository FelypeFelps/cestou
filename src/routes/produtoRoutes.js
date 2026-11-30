const express = require('express');
const produtoController = require('../controllers/produtoController');

const router = express.Router();

router.get('/', produtoController.listar);
router.get('/cadastrar', produtoController.exibirCadastro);
router.post('/cadastrar', produtoController.cadastrar);
router.get('/editar/:id', produtoController.exibirEdicao);
router.post('/editar/:id', produtoController.atualizar);
router.post('/excluir/:id', produtoController.excluir);

module.exports = router;
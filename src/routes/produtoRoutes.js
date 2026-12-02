const express = require('express');
const produtoController = require('../controllers/produtoController');

const router = express.Router();

function requerLoja(req, res, next) {
    if (!req.conta) {
        return res.redirect('/conta/entrar?tipo=loja');
    }
    if (req.conta.tipo !== 'loja') {
        return res.status(403).send('Entre com uma conta de loja para gerenciar produtos.');
    }
    next();
}

router.use((req, res, next) => {
    res.locals.paginaAtual = 'produtos';
    next();
});

router.get('/', produtoController.listar);
router.get('/cadastrar', requerLoja, produtoController.exibirCadastro);
router.post('/cadastrar', requerLoja, produtoController.cadastrar);
router.get('/editar/:id', requerLoja, produtoController.exibirEdicao);
router.post('/editar/:id', requerLoja, produtoController.atualizar);
router.post('/excluir/:id', requerLoja, produtoController.excluir);

module.exports = router;

const express = require('express');
const lista = require('../controllers/listaController');
const pedidos = require('../controllers/pedidoController');

const router = express.Router();

router.use((req, res, next) => {
    if (!req.conta) return res.redirect(303, '/conta/entrar');
    if (req.conta.tipo !== 'pessoa') return res.status(403).send('Entre com uma conta de pessoa para montar a lista.');
    res.locals.paginaAtual = 'lista';
    next();
});

router.get('/', lista.exibir);
router.post('/itens', lista.adicionar);
router.post('/itens/:id', lista.atualizar);
router.post('/itens/:id/remover', lista.remover);
router.get('/confirmar/:loja', pedidos.revisar);
router.post('/confirmar/:loja', pedidos.confirmar);

module.exports = router;

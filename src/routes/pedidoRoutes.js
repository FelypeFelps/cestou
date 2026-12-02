const express = require('express');
const pedidos = require('../controllers/pedidoController');

const router = express.Router();

router.use((req, res, next) => {
    if (!req.conta) return res.redirect(303, '/conta/entrar');
    res.locals.paginaAtual = 'pedidos';
    next();
});

router.get('/', pedidos.listar);
router.get('/:id', pedidos.exibir);
router.post('/:id/status', (req, res, next) => {
    if (req.conta.tipo !== 'loja') return res.status(403).send('Somente a loja pode atualizar o pedido.');
    next();
}, pedidos.atualizar);

module.exports = router;

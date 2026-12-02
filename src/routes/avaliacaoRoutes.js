
const express = require('express');
const avaliacoes = require('../controllers/avaliacaoController');

const router = express.Router();

router.use((req, res, next) => {
    if (!req.conta) {
        return res.redirect(303, '/conta/entrar');
    }

    if (req.conta.tipo !== 'pessoa') {
        return res.status(403).send('Somente clientes podem avaliar compras.');
    }

    next();
});

router.post('/:id', avaliacoes.cadastrar);

module.exports = router;
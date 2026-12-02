const express = require('express');
const contaController = require('../controllers/contaController');

const router = express.Router();

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

function requerLoja(req, res, next) {
    if (!req.conta) {
        return res.redirect(303, '/conta/entrar?tipo=loja');
    }
    if (req.conta.tipo !== 'loja') {
        return res.status(403).send('Entre com uma conta de loja para editar esses dados.');
    }
    next();
}

router.get('/', contaController.exibirPerfil);
router.get('/editar', requerLoja, contaController.exibirEdicaoLoja);
router.post('/editar', requerLoja, contaController.editarLoja);
router.get('/cadastro', contaController.exibirCadastro);
router.post('/cadastro', contaController.cadastrar);
router.get('/entrar', contaController.exibirEntrada);
router.post('/entrar', contaController.entrar);
router.post('/sair', contaController.sair);

module.exports = router;

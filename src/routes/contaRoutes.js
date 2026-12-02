const express = require('express');
const contaController = require('../controllers/contaController');

const router = express.Router();

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

router.get('/', contaController.exibirPerfil);
router.get('/cadastro', contaController.exibirCadastro);
router.post('/cadastro', contaController.cadastrar);
router.get('/entrar', contaController.exibirEntrada);
router.post('/entrar', contaController.entrar);
router.post('/sair', contaController.sair);

module.exports = router;

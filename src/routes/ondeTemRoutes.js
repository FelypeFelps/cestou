
const express = require('express');
const ondeTemController = require('../controllers/ondeTemController');

const router = express.Router();

router.get('/', ondeTemController.exibir);

module.exports = router;

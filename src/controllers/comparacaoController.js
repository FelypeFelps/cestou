const produtoModel = require('../models/produtoModel');

exports.exibir = (req, res) => {
    const comparacao = produtoModel.obterComparacao();

    res.render('comparacao/index', { comparacao });
};

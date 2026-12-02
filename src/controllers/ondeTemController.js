
const produtoModel = require('../models/produtoModel');

exports.exibir = (req, res) => {
    const comparacao = produtoModel.obterComparacao();

    const lojas = comparacao.ofertas
        .filter(oferta => oferta.preco !== null)
        .sort((a, b) => a.preco - b.preco);

    res.render('onde-tem/index', {
        comparacao,
        lojas
    });
};

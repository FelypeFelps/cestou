const lojaModel = require('../models/lojaModel');
const { compararPorAvaliacao } = require('../models/ordenacaoLojas');

exports.exibir = async (req, res) => {
    const busca = typeof req.query.q === 'string'
        ? req.query.q.trim().slice(0, 400)
        : '';

    const bairro = typeof req.query.bairro === 'string'
        ? req.query.bairro.trim().slice(0, 100)
        : '';

    const ordenar = req.query.ordenar === 'avaliacao'
        ? 'avaliacao'
        : 'loja';

    const lojas = await lojaModel.listarLojas({
        busca,
        bairro
    });

    if (ordenar === 'avaliacao') {
        lojas.sort(compararPorAvaliacao);
    }

    res.render('onde-tem/index', {
        busca,
        bairro,
        ordenar,
        lojas,
        paginaAtual: 'onde-tem'
    });
};
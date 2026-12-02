const lojaModel = require('../models/lojaModel');

exports.exibir = async (req, res) => {
    const busca = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 400) : '';
    const bairro = typeof req.query.bairro === 'string' ? req.query.bairro.trim().slice(0, 100) : '';
    const lojas = await lojaModel.listarLojas({ busca, bairro });

    res.render('onde-tem/index', { busca, bairro, lojas, paginaAtual: 'onde-tem' });
};

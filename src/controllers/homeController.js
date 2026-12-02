const lojaModel = require('../models/lojaModel');
const categorias = require('../models/categoriasProduto');

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

exports.index = async (req, res) => {
    const sugestoes = await lojaModel.buscarCatalogo('', { sugestoes: true });
    const produto = sugestoes[0] ?? null;
    const ofertas = produto ? (await lojaModel.buscarOfertas(produto)).slice(0, 3) : [];
    const menorPreco = ofertas.find(oferta => oferta.estoque !== 0)?.preco ?? null;

    res.render('cliente/index', { categorias, sugestoes, produto, ofertas, menorPreco, moeda });
};

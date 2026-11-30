
const produtoModel = require('../models/produtoModel');

exports.listar = async (req, res) => {
    const produtos = await produtoModel.listar();

    res.render('produtos/index', { produtos });
};

exports.exibirCadastro = (req, res) => {
    const produto = {
        nome: '',
        marca: '',
        embalagem: ''
    };

    res.render('produtos/cadastro', { produto, erro: null });
};

exports.exibirEdicao = async (req, res) => {
    const id = req.params.id;
    const produto = await produtoModel.buscarPorId(id);

    if (!produto) {
        return res.status(404).send('Produto não encontrado.');
    }

    res.render('produtos/editar', { produto, erro: null });
};
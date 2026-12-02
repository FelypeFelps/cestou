
const produtoModel = require('../models/produtoModel');

function idValido(id) {
    return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;
}

function obterDados(body) {
    return {
        nome: typeof body.nome === 'string' ? body.nome.trim() : '',
        marca: typeof body.marca === 'string' ? body.marca.trim() : '',
        embalagem: typeof body.embalagem === 'string' ? body.embalagem.trim() : ''
    };
}

function validarProduto(produto) {
    if (!produto.nome || !produto.marca || !produto.embalagem) {
        return 'Preencha todos os campos obrigatórios.';
    }

    if (produto.nome.length > 150 || produto.marca.length > 100 || produto.embalagem.length > 50) {
        return 'Verifique o tamanho dos campos informados.';
    }

    return null;
}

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

exports.cadastrar = async (req, res) => {
    const produto = obterDados(req.body || {});
    const erro = validarProduto(produto);

    if (erro) {
        return res.status(400).render('produtos/cadastro', { produto, erro });
    }

    await produtoModel.cadastrar(produto);

    res.redirect('/produtos');
};

exports.exibirEdicao = async (req, res) => {
    const id = req.params.id;

    if (!idValido(id)) {
        return res.status(400).send('ID de produto inválido.');
    }

    const produto = await produtoModel.buscarPorId(id);

    if (!produto) {
        return res.status(404).send('Produto não encontrado.');
    }

    res.render('produtos/editar', { produto, erro: null });
};

exports.atualizar = async (req, res) => {
    const id = req.params.id;

    if (!idValido(id)) {
        return res.status(400).send('ID de produto inválido.');
    }

    const produto = obterDados(req.body || {});
    produto.id = id;

    const erro = validarProduto(produto);

    if (erro) {
        return res.status(400).render('produtos/editar', { produto, erro });
    }

    const resultado = await produtoModel.atualizar(id, produto);

    if (resultado === 0) {
        return res.status(404).send('Produto não encontrado.');
    }

    res.redirect('/produtos');
};

exports.excluir = async (req, res) => {
    const id = req.params.id;

    if (!idValido(id)) {
        return res.status(400).send('ID de produto inválido.');
    }

    const resultado = await produtoModel.excluir(id);

    if (resultado === 0) {
        return res.status(404).send('Produto não encontrado.');
    }

    res.redirect('/produtos');
};
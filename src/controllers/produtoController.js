const produtoModel = require('../models/produtoModel');

function idValido(id) {
    return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;
}

function obterDados(body) {
    const texto = campo => typeof body[campo] === 'string' ? body[campo].trim() : '';
    return {
        nome: texto('nome'),
        marca: texto('marca'),
        embalagem: texto('embalagem'),
        preco: texto('preco'),
        descricao: texto('descricao')
    };
}

function validarProduto(produto) {
    if (!produto.nome || !produto.marca || !produto.embalagem || !produto.preco) {
        return 'Preencha todos os campos obrigatórios.';
    }

    if (produto.nome.length > 150 || produto.marca.length > 100 ||
        produto.embalagem.length > 50 || produto.descricao.length > 255) {
        return 'Verifique o tamanho dos campos informados.';
    }

    if (!/^\d{1,8}(?:[.,]\d{1,2})?$/.test(produto.preco) ||
        Number(produto.preco.replace(',', '.')) <= 0) {
        return 'Informe um preço maior que zero com até duas casas decimais.';
    }

    return null;
}

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

exports.listar = async (req, res) => {
    const gerenciaLoja = req.conta?.tipo === 'loja';
    const produtos = await produtoModel.listar(gerenciaLoja ? req.conta.id : null);

    res.render('produtos/index', { produtos, gerenciaLoja, moeda });
};

exports.exibirCadastro = (req, res) => {
    res.render('produtos/cadastro', { produto: obterDados({}), erro: null });
};

exports.cadastrar = async (req, res) => {
    const produto = obterDados(req.body || {});
    const erro = validarProduto(produto);
    if (erro) {
        return res.status(400).render('produtos/cadastro', { produto, erro });
    }

    await produtoModel.cadastrar(produto, req.conta.id);
    res.redirect('/produtos');
};

exports.exibirEdicao = async (req, res) => {
    const { id } = req.params;
    if (!idValido(id)) {
        return res.status(400).send('ID de produto inválido.');
    }
    const produto = await produtoModel.buscarPorId(id, req.conta.id);
    if (!produto) {
        return res.status(404).send('Produto não encontrado.');
    }

    res.render('produtos/editar', { produto, erro: null });
};

exports.atualizar = async (req, res) => {
    const { id } = req.params;
    if (!idValido(id)) {
        return res.status(400).send('ID de produto inválido.');
    }
    if (!await produtoModel.buscarPorId(id, req.conta.id)) {
        return res.status(404).send('Produto não encontrado.');
    }

    const produto = { ...obterDados(req.body || {}), id };
    const erro = validarProduto(produto);
    if (erro) {
        return res.status(400).render('produtos/editar', { produto, erro });
    }

    const resultado = await produtoModel.atualizar(id, produto, req.conta.id);
    if (resultado === 0 && !await produtoModel.buscarPorId(id, req.conta.id)) {
        return res.status(404).send('Produto não encontrado.');
    }
    res.redirect('/produtos');
};

exports.excluir = async (req, res) => {
    const { id } = req.params;
    if (!idValido(id)) {
        return res.status(400).send('ID de produto inválido.');
    }

    const resultado = await produtoModel.excluir(id, req.conta.id);
    if (resultado === 0) {
        return res.status(404).send('Produto não encontrado.');
    }
    res.redirect('/produtos');
};

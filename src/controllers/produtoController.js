const produtoModel = require('../models/produtoModel');
const categorias = require('../models/categoriasProduto');

const ESTOQUE_MAXIMO = 4294967295;

function idValido(id) {
    return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;
}

function obterDados(body) {
    const texto = campo => typeof body[campo] === 'string' ? body[campo].trim() : '';
    const categoria = body.categoria ?? '';
    return {
        nome: texto('nome'),
        marca: texto('marca'),
        embalagem: texto('embalagem'),
        categoria: typeof categoria === 'string' ? categoria.trim() : null,
        preco: texto('preco'),
        estoque: texto('estoque'),
        descricao: texto('descricao')
    };
}

function estoqueValido(valor) {
    return /^\d{1,10}$/.test(valor) && Number(valor) <= ESTOQUE_MAXIMO;
}

function numeroDoEstoque(valor) {
    return valor === '' ? null : Number(valor);
}

function validarProduto(produto, requerEstoque) {
    if (!produto.nome || !produto.marca || !produto.embalagem || !produto.preco) {
        return 'Preencha todos os campos obrigatórios.';
    }

    if (produto.nome.length > 150 || produto.marca.length > 100 ||
        produto.embalagem.length > 50 || produto.descricao.length > 255) {
        return 'Verifique o tamanho dos campos informados.';
    }

    if (produto.categoria !== '' && !Object.hasOwn(categorias, produto.categoria)) {
        return 'Selecione uma categoria válida.';
    }

    if (!/^\d{1,8}(?:[.,]\d{1,2})?$/.test(produto.preco) ||
        Number(produto.preco.replace(',', '.')) <= 0) {
        return 'Informe um preço maior que zero com até duas casas decimais.';
    }

    if ((requerEstoque || produto.estoque !== '') && !estoqueValido(produto.estoque)) {
        return 'Informe o estoque em unidades, com um número inteiro maior ou igual a zero.';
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
    res.render('produtos/cadastro', { produto: obterDados({}), categorias, erro: null, requerEstoque: true });
};

exports.cadastrar = async (req, res) => {
    const produto = obterDados(req.body || {});
    const erro = validarProduto(produto, true);
    if (erro) {
        return res.status(400).render('produtos/cadastro', { produto, categorias, erro, requerEstoque: true });
    }

    await produtoModel.cadastrar({ ...produto, estoque: numeroDoEstoque(produto.estoque) }, req.conta.id);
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

    res.render('produtos/editar', {
        produto, categorias, estoqueAnterior: produto.estoque, erro: null, requerEstoque: produto.estoque !== null
    });
};

exports.atualizar = async (req, res) => {
    const { id } = req.params;
    if (!idValido(id)) {
        return res.status(400).send('ID de produto inválido.');
    }
    const atual = await produtoModel.buscarPorId(id, req.conta.id);
    if (!atual) {
        return res.status(404).send('Produto não encontrado.');
    }

    const body = req.body || {};
    const produto = { ...obterDados(body), id };
    const informouCategoria = Object.hasOwn(body, 'categoria');
    if (!informouCategoria) {
        produto.categoria = atual.categoria ?? '';
    }
    if (!Object.hasOwn(body, 'estoque')) {
        produto.estoque = String(atual.estoque ?? '');
    }
    const anterior = body.estoque_anterior ?? String(atual.estoque ?? '');
    const anteriorValido = typeof anterior === 'string' && (anterior === '' || estoqueValido(anterior));
    const estoqueAnterior = anteriorValido ? numeroDoEstoque(anterior) : atual.estoque;
    const requerEstoque = atual.estoque !== null;
    const erro = anteriorValido ? validarProduto(produto, requerEstoque) : 'Confira o estoque informado.';
    if (erro) {
        return res.status(400).render('produtos/editar', { produto, categorias, estoqueAnterior, erro, requerEstoque });
    }

    const salvo = {
        ...produto,
        categoria: informouCategoria ? produto.categoria : undefined,
        estoque: numeroDoEstoque(produto.estoque)
    };
    const resultado = await produtoModel.atualizar(id, salvo, req.conta.id, estoqueAnterior);
    if (resultado === 0) {
        const recente = await produtoModel.buscarPorId(id, req.conta.id);
        if (!recente) {
            return res.status(404).send('Produto não encontrado.');
        }
        if (recente.estoque !== estoqueAnterior) {
            produto.estoque = recente.estoque;
            return res.status(409).render('produtos/editar', {
                produto, categorias, estoqueAnterior: recente.estoque, requerEstoque: recente.estoque !== null,
                erro: 'O estoque mudou enquanto o produto estava aberto. Confira a quantidade atual e salve novamente.'
            });
        }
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

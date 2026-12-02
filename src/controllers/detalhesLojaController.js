const lojaModel = require('../models/lojaModel');
const avaliacaoModel = require('../models/avaliacaoModel');
const categorias = require('../models/categoriasProduto');

exports.redirecionar = (req, res) => {
    res.redirect('/onde-tem');
};

exports.exibir = async (req, res) => {
    const id = req.params.id;

    if (!/^[1-9]\d{0,9}$/.test(id) ||
        Number(id) > 2147483647) {

        return res.status(404).render(
            'detalhes-loja/index',
            {
                loja: null,
                paginaAtual: 'onde-tem'
            }
        );
    }

    const loja = await lojaModel.buscarLoja(id);

    if (!loja) {
        return res.status(404).render(
            'detalhes-loja/index',
            {
                loja: null,
                paginaAtual: 'onde-tem'
            }
        );
    }

    const [produtos, resumoAvaliacoes, avaliacoes] =
        await Promise.all([
            lojaModel.listarProdutosDaLoja(id),
            avaliacaoModel.resumoPorLoja(id),
            avaliacaoModel.listarPorLoja(id)
        ]);

    const busca = new URLSearchParams();

    if (typeof req.query.q === 'string' &&
        req.query.q.length <= 400 &&
        req.query.q) {

        busca.set('q', req.query.q);
    }

    if (typeof req.query.bairro === 'string' &&
        req.query.bairro.length <= 100) {

        busca.set('bairro', req.query.bairro);
    }

    if (req.query.ordenar === 'avaliacao') {
        busca.set('ordenar', 'avaliacao');
    }

    const produtoId = req.query.produto;

    const veioDaComparacao =
        typeof produtoId === 'string' &&
        /^[1-9]\d{0,9}$/.test(produtoId) &&
        Number(produtoId) <= 2147483647;

    const filtros = busca.size ? '?' + busca : '';

    const comparacao = new URLSearchParams({
        produto: produtoId
    });

    if (['loja', 'avaliacao'].includes(req.query.ordenar)) {
        comparacao.set('ordenar', req.query.ordenar);
    }

    if (busca.has('q')) {
        comparacao.set('q', busca.get('q'));
    }

    if (typeof req.query.categoria === 'string' && Object.hasOwn(categorias, req.query.categoria)) {
        comparacao.set('categoria', req.query.categoria);
    }

    const voltar = veioDaComparacao
        ? '/comparacao?' + comparacao
        : '/onde-tem' + filtros;

    const textoVoltar = veioDaComparacao
        ? 'Voltar à comparação'
        : 'Voltar às lojas';

    res.render('detalhes-loja/index', {
        loja,
        produtos,
        resumoAvaliacoes,
        avaliacoes,
        voltar,
        textoVoltar,
        paginaAtual: 'onde-tem'
    });
};

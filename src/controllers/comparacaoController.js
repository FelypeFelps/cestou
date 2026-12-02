const lojaModel = require('../models/lojaModel');
const categorias = require('../models/categoriasProduto');
const { compararPorAvaliacao } = require('../models/ordenacaoLojas');

exports.exibir = async (req, res) => {
    const busca = typeof req.query.q === 'string'
        ? req.query.q.trim().slice(0, 150)
        : '';

    const ordenar = ['loja', 'avaliacao'].includes(req.query.ordenar)
        ? req.query.ordenar
        : 'preco';

    const id = req.query.produto;
    const categoria = typeof req.query.categoria === 'string'
        && Object.hasOwn(categorias, req.query.categoria) ? req.query.categoria : '';

    const pagina = {
        busca,
        categoria,
        nomeCategoria: categorias[categoria],
        ordenar,
        catalogo: [],
        produto: null,
        ofertas: [],
        menorPreco: null,
        selecaoDireta: id !== undefined,
        erro: null,
        paginaAtual: 'comparar'
    };

    if (id !== undefined) {
        if (typeof id !== 'string' ||
            !/^[1-9]\d{0,9}$/.test(id) ||
            Number(id) > 2147483647) {

            pagina.erro = 'Produto inválido para comparação.';

            return res.status(400).render(
                'comparacao/index',
                pagina
            );
        }

        pagina.produto = await lojaModel.buscarProdutoPublico(id);

        if (!pagina.produto) {
            pagina.erro = 'Produto não encontrado no catálogo das lojas.';

            return res.status(404).render(
                'comparacao/index',
                pagina
            );
        }
    } else {
        pagina.catalogo = await lojaModel.buscarCatalogo(busca, { categoria });

        if (pagina.catalogo.length === 1) {
            [pagina.produto] = pagina.catalogo;
        }
    }

    if (pagina.produto) {
        pagina.ofertas = await lojaModel.buscarOfertas(pagina.produto);

        pagina.menorPreco = pagina.ofertas.find(
            oferta => oferta.estoque !== 0
        )?.preco ?? null;

        if (ordenar === 'loja') {
            pagina.ofertas.sort(
                (a, b) => a.loja_nome.localeCompare(
                    b.loja_nome,
                    'pt-BR'
                )
            );
        } else if (ordenar === 'avaliacao') {
            pagina.ofertas.sort(compararPorAvaliacao);
        }
    }

    res.render('comparacao/index', pagina);
};

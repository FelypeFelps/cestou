
const lista = require('../models/listaModel');
const pedidos = require('../models/pedidoModel');
const avaliacoes = require('../models/avaliacaoModel');
const { idValido } = require('./listaController');

const rotulos = {
    recebido: 'Recebido',
    preparando: 'Em preparação',
    pronto_retirada: 'Pronto para retirada',
    em_entrega: 'Saiu para entrega',
    concluido: 'Concluído',
    cancelado: 'Cancelado'
};

function proximosStatus(pedido) {
    if (pedido.status === 'recebido') return ['preparando', 'cancelado'];
    if (pedido.status === 'preparando') {
        return [pedido.recebimento === 'entrega' ? 'em_entrega' : 'pronto_retirada', 'cancelado'];
    }
    if (['pronto_retirada', 'em_entrega'].includes(pedido.status)) return ['concluido'];
    return [];
}

async function revisar(req, res, dados = { recebimento: 'retirada', endereco: '' }, erro = null) {
    if (!idValido(req.params.loja)) return res.status(400).send('Loja inválida.');
    const [itens, [loja]] = await Promise.all([
        lista.listar(req.conta.id),
        lista.comparar(req.conta.id, req.params.loja)
    ]);
    if (!loja || loja.itens.size !== itens.length ||
        itens.some(item => loja.itens.get(item.id)?.quantidade !== item.quantidade)) {
        return res.redirect(303, '/minha-lista?aviso=alterada');
    }
    res.status(erro ? 400 : 200).render('pedidos/revisar', {
        loja, dados, erro, versao: lista.versaoDaCesta(loja)
    });
}

exports.revisar = (req, res) => revisar(req, res);

exports.confirmar = async (req, res) => {
    if (!idValido(req.params.loja)) return res.status(400).send('Loja inválida.');
    const { recebimento, versao } = req.body || {};
    const endereco = typeof req.body?.endereco === 'string' ? req.body.endereco.trim() : '';
    if (!['retirada', 'entrega'].includes(recebimento)) {
        return revisar(req, res, undefined, 'Escolha retirada ou entrega.');
    }
    if (recebimento === 'entrega' && (!endereco || endereco.length > 255)) {
        return revisar(req, res, { recebimento, endereco: endereco.slice(0, 255) },
            'Informe o endereço de entrega com até 255 caracteres.');
    }
    const id = await pedidos.confirmar(req.conta.id, req.params.loja, recebimento,
        recebimento === 'entrega' ? endereco : null, versao);
    res.redirect(303, id ? '/pedidos/' + id : '/minha-lista?aviso=alterada');
};

exports.listar = async (req, res) => {
    res.render('pedidos/index', { pedidos: await pedidos.listar(req.conta), rotulos });
};

exports.exibir = async (req, res) => {
    const { id } = req.params;
    const pedido = idValido(id) ? await pedidos.buscar(req.conta, id) : null;
    if (!pedido) return res.status(404).send('Pedido não encontrado.');

    const [itens, avaliacao] = await Promise.all([
        pedidos.listarItens(id),
        pedido.status === 'concluido'
            ? avaliacoes.buscarPorPedido(id)
            : Promise.resolve(null)
    ]);

    res.render('pedidos/detalhes', {
        pedido,
        itens,
        rotulos,
        avaliacao,
        proximos: req.conta.tipo === 'loja' ? proximosStatus(pedido) : []
    });
};

exports.atualizar = async (req, res) => {
    const { id } = req.params;
    const pedido = idValido(id) ? await pedidos.buscar(req.conta, id) : null;
    if (!pedido) return res.status(404).send('Pedido não encontrado.');

    const { status, anterior } = req.body || {};
    if (anterior !== pedido.status || !proximosStatus(pedido).includes(status) ||
        !await pedidos.atualizarStatus(req.conta.id, id, anterior, status)) {
        return res.status(409).send('O status mudou ou a atualização não é válida. Volte ao pedido e atualize a página.');
    }
    res.redirect(303, '/pedidos/' + id);
};
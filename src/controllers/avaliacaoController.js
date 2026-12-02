
const avaliacoes = require('../models/avaliacaoModel');
const pedidos = require('../models/pedidoModel');
const { idValido } = require('./listaController');

exports.cadastrar = async (req, res) => {
    const { id } = req.params;

    if (!idValido(id)) {
        return res.status(400).send('ID de pedido inválido.');
    }

    if (req.conta?.tipo !== 'pessoa') {
        return res.status(403).send('Somente clientes podem avaliar compras.');
    }

    const pedido = await pedidos.buscar(req.conta, id);

    if (!pedido) {
        return res.status(404).send('Pedido não encontrado.');
    }

    if (pedido.status !== 'concluido') {
        return res.status(409).send('Somente compras concluídas podem ser avaliadas.');
    }

    const nota = req.body?.nota;
    const comentarioInformado = req.body?.comentario;

    if (typeof nota !== 'string' || !/^[1-5]$/.test(nota)) {
        return res.status(400).send('Informe uma nota de 1 a 5.');
    }

    if (comentarioInformado !== undefined &&
        typeof comentarioInformado !== 'string') {
        return res.status(400).send('Comentário inválido.');
    }

    const comentario = (comentarioInformado || '').trim();

    if (comentario.length > 500) {
        return res.status(400).send('O comentário deve ter até 500 caracteres.');
    }

    const cadastrada = await avaliacoes.cadastrar(
        req.conta.id,
        id,
        Number(nota),
        comentario || null
    );

    if (!cadastrada) {
        return res.status(409).send('Este pedido já foi avaliado ou não pode ser avaliado.');
    }

    res.redirect(303, '/pedidos/' + id);
};
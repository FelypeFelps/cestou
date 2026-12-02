
const conexao = require('./conexao');

async function buscarPorPedido(pedidoId) {
    const [[avaliacao]] = await conexao.execute(
        `SELECT id, pedido_id, nota, comentario, criado_em
         FROM avaliacoes
         WHERE pedido_id = ?`,
        [pedidoId]
    );

    return avaliacao || null;
}

async function cadastrar(clienteId, pedidoId, nota, comentario) {
    try {
        const [resultado] = await conexao.execute(
            `INSERT INTO avaliacoes (pedido_id, nota, comentario)
             SELECT p.id, ?, ?
             FROM pedidos p
             WHERE p.id = ?
               AND p.cliente_id = ?
               AND p.status = 'concluido'`,
            [nota, comentario, pedidoId, clienteId]
        );

        return resultado.affectedRows === 1;
    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return false;
        }

        throw erro;
    }
}

async function listarPorLoja(lojaId) {
    const [avaliacoes] = await conexao.execute(
        `SELECT a.id, a.nota, a.comentario, a.criado_em,
                cliente.nome AS cliente_nome
         FROM avaliacoes a
         JOIN pedidos p ON p.id = a.pedido_id
         JOIN contas cliente ON cliente.id = p.cliente_id
         WHERE p.loja_id = ?
         ORDER BY a.criado_em DESC, a.id DESC`,
        [lojaId]
    );

    return avaliacoes;
}

async function resumoPorLoja(lojaId) {
    const [[resumo]] = await conexao.execute(
        `SELECT COUNT(a.id) AS total,
                ROUND(AVG(a.nota), 1) AS media
         FROM avaliacoes a
         JOIN pedidos p ON p.id = a.pedido_id
         WHERE p.loja_id = ?`,
        [lojaId]
    );

    return {
        total: Number(resumo.total),
        media: resumo.media === null ? null : Number(resumo.media)
    };
}

module.exports = {
    buscarPorPedido,
    cadastrar,
    listarPorLoja,
    resumoPorLoja
};
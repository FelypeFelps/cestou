const conexao = require('./conexao');
const lista = require('./listaModel');

async function confirmar(clienteId, lojaId, recebimento, endereco, versao) {
    return lista.transacaoDaConta(clienteId, async db => {
        const itens = await lista.listar(clienteId, db);
        const [loja] = await lista.comparar(clienteId, lojaId, db);
        if (!loja || loja.itens.size !== itens.length || lista.versaoDaCesta(loja) !== versao) {
            return null;
        }

        const [pedido] = await db.execute(
            'INSERT INTO pedidos (cliente_id, loja_id, recebimento, endereco_entrega, total) VALUES (?, ?, ?, ?, ?)',
            [clienteId, lojaId, recebimento, endereco, (loja.centavos / 100).toFixed(2)]
        );
        const valores = [...loja.itens.values()].map(item => [
            pedido.insertId, item.nome, item.marca, item.embalagem, item.quantidade, item.preco
        ]);
        await db.query(
            'INSERT INTO pedido_itens (pedido_id, nome, marca, embalagem, quantidade, preco_unitario) VALUES ?',
            [valores]
        );
        await db.execute('DELETE FROM lista_itens WHERE conta_id = ?', [clienteId]);
        return pedido.insertId;
    });
}

const dadosPedido = `
    SELECT p.*, loja.loja_nome, loja.loja_endereco, cliente.nome AS cliente_nome
    FROM pedidos p
    JOIN contas loja ON loja.id = p.loja_id
    JOIN contas cliente ON cliente.id = p.cliente_id
`;

function filtroDaConta(conta) {
    return conta.tipo === 'loja' ? 'p.loja_id' : 'p.cliente_id';
}

async function listar(conta) {
    const [pedidos] = await conexao.execute(
        `${dadosPedido} WHERE ${filtroDaConta(conta)} = ? ORDER BY p.id DESC`,
        [conta.id]
    );
    return pedidos;
}

async function buscar(conta, id) {
    const [[pedido]] = await conexao.execute(
        `${dadosPedido} WHERE ${filtroDaConta(conta)} = ? AND p.id = ?`,
        [conta.id, id]
    );
    return pedido || null;
}

async function listarItens(pedidoId) {
    const [itens] = await conexao.execute(
        'SELECT nome, marca, embalagem, quantidade, preco_unitario FROM pedido_itens WHERE pedido_id = ? ORDER BY id',
        [pedidoId]
    );
    return itens;
}

async function atualizarStatus(lojaId, id, anterior, novo) {
    const [resultado] = await conexao.execute(
        'UPDATE pedidos SET status = ? WHERE id = ? AND loja_id = ? AND status = ?',
        [novo, id, lojaId, anterior]
    );
    return resultado.affectedRows === 1;
}

module.exports = { confirmar, listar, buscar, listarItens, atualizarStatus };

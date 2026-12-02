const conexao = require('./conexao');
const lista = require('./listaModel');

async function confirmar(clienteId, lojaId, recebimento, endereco, versao) {
    return lista.transacaoDaConta(clienteId, async db => {
        const itens = await lista.listar(clienteId, db);
        const [loja] = await lista.comparar(clienteId, lojaId, db);
        if (!loja || loja.itens.size !== itens.length || lista.versaoDaCesta(loja) !== versao) {
            return null;
        }

        const ofertas = [...loja.itens.values()];
        const reservas = new Map();
        for (const item of ofertas) {
            if (item.estoque !== null) {
                const quantidade = (reservas.get(item.produtoId) || 0) + item.quantidade;
                if (quantidade > item.estoque) return null;
                reservas.set(item.produtoId, quantidade);
            }
        }

        const [pedido] = await db.execute(
            'INSERT INTO pedidos (cliente_id, loja_id, recebimento, endereco_entrega, total) VALUES (?, ?, ?, ?, ?)',
            [clienteId, lojaId, recebimento, endereco, (loja.centavos / 100).toFixed(2)]
        );
        const valores = ofertas.map(item => [
            pedido.insertId, item.nome, item.marca, item.embalagem, item.quantidade, item.preco,
            item.produtoId, item.estoque !== null
        ]);
        await db.query(
            `INSERT INTO pedido_itens
                (pedido_id, nome, marca, embalagem, quantidade, preco_unitario, produto_id, estoque_reservado)
             VALUES ?`,
            [valores]
        );
        for (const [produtoId, quantidade] of reservas) {
            await db.execute('UPDATE produtos SET estoque = estoque - ? WHERE id = ?', [quantidade, produtoId]);
        }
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
    async function mudarStatus(db) {
        const [resultado] = await db.execute(
            'UPDATE pedidos SET status = ? WHERE id = ? AND loja_id = ? AND status = ?',
            [novo, id, lojaId, anterior]
        );
        return resultado.affectedRows === 1;
    }

    if (novo !== 'cancelado') return mudarStatus(conexao);

    try {
        return await lista.transacaoDaConta(lojaId, async db => {
            if (!await mudarStatus(db)) return false;

            const [reservas] = await db.execute(
                `SELECT produto_id, SUM(quantidade) AS quantidade FROM pedido_itens
                 WHERE pedido_id = ? AND estoque_reservado = TRUE AND produto_id IS NOT NULL
                 GROUP BY produto_id ORDER BY produto_id`,
                [id]
            );
            for (const reserva of reservas) {
                await db.execute(
                    'UPDATE produtos SET estoque = estoque + ? WHERE id = ? AND loja_id = ? AND estoque IS NOT NULL',
                    [Number(reserva.quantidade), reserva.produto_id, lojaId]
                );
            }
            return true;
        });
    } catch (erro) {
        if (erro.code === 'ER_WARN_DATA_OUT_OF_RANGE') return false;
        throw erro;
    }
}

module.exports = { confirmar, listar, buscar, listarItens, atualizarStatus };

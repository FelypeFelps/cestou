const { createHash } = require('node:crypto');
const conexao = require('./conexao');

const mesmoProduto = `
    CONVERT(p.nome USING utf8mb4) COLLATE utf8mb4_unicode_ci = i.nome
    AND CONVERT(p.marca USING utf8mb4) COLLATE utf8mb4_unicode_ci = i.marca
    AND CONVERT(p.embalagem USING utf8mb4) COLLATE utf8mb4_unicode_ci = i.embalagem
`;

async function transacaoDaConta(contaId, operacao) {
    const db = await conexao.getConnection();
    try {
        await db.beginTransaction();
        await db.execute('SELECT id FROM contas WHERE id = ? FOR UPDATE', [contaId]);
        const resultado = await operacao(db);
        await db.commit();
        return resultado;
    } catch (erro) {
        await db.rollback();
        throw erro;
    } finally {
        db.release();
    }
}

async function adicionar(contaId, produtoId) {
    return transacaoDaConta(contaId, async db => {
        const [[produto]] = await db.execute(
            `SELECT p.nome, p.marca, p.embalagem FROM produtos p
             JOIN contas c ON c.id = p.loja_id AND c.tipo = 'loja'
             WHERE p.id = ? AND p.preco > 0`,
            [produtoId]
        );
        if (!produto) return 'produto';

        const campos = [contaId, produto.nome, produto.marca, produto.embalagem];
        const [[item]] = await db.execute(
            'SELECT id, quantidade FROM lista_itens WHERE conta_id = ? AND nome = ? AND marca = ? AND embalagem = ?',
            campos
        );
        if (item) {
            if (item.quantidade >= 999) return 'quantidade';
            await db.execute('UPDATE lista_itens SET quantidade = quantidade + 1 WHERE id = ?', [item.id]);
        } else {
            const [[{ total }]] = await db.execute('SELECT COUNT(*) AS total FROM lista_itens WHERE conta_id = ?', [contaId]);
            if (Number(total) >= 100) return 'limite';
            await db.execute(
                'INSERT INTO lista_itens (conta_id, nome, marca, embalagem, quantidade) VALUES (?, ?, ?, ?, 1)',
                campos
            );
        }
        return null;
    });
}

async function atualizar(contaId, itemId, quantidade) {
    return transacaoDaConta(contaId, async db => {
        await db.execute('UPDATE lista_itens SET quantidade = ? WHERE conta_id = ? AND id = ?',
            [quantidade, contaId, itemId]);
    });
}

async function remover(contaId, itemId) {
    return transacaoDaConta(contaId, async db => {
        await db.execute('DELETE FROM lista_itens WHERE conta_id = ? AND id = ?', [contaId, itemId]);
    });
}

async function listar(contaId, db = conexao) {
    const [itens] = await db.execute(
        'SELECT id, nome, marca, embalagem, quantidade FROM lista_itens WHERE conta_id = ? ORDER BY nome, id',
        [contaId]
    );
    return itens;
}

async function comparar(contaId, lojaId = null, db = conexao) {
    const [ofertas] = await db.execute(
        `SELECT i.id, i.nome, i.marca, i.embalagem, i.quantidade,
                c.id AS lojaId, c.loja_nome AS lojaNome, c.loja_endereco AS lojaEndereco, p.preco
         FROM lista_itens i
         JOIN produtos p ON ${mesmoProduto}
         JOIN contas c ON c.id = p.loja_id AND c.tipo = 'loja'
         WHERE i.conta_id = ? AND p.preco > 0 ${lojaId === null ? '' : 'AND c.id = ?'}
         ORDER BY c.id, i.id, p.preco, p.id
         ${db === conexao ? '' : 'FOR SHARE'}`,
        lojaId === null ? [contaId] : [contaId, lojaId]
    );
    const lojas = new Map();
    for (const oferta of ofertas) {
        if (!lojas.has(oferta.lojaId)) {
            lojas.set(oferta.lojaId, {
                id: oferta.lojaId, nome: oferta.lojaNome, endereco: oferta.lojaEndereco,
                itens: new Map(), centavos: 0
            });
        }
        const loja = lojas.get(oferta.lojaId);
        if (!loja.itens.has(oferta.id)) {
            const subtotal = Math.round(Number(oferta.preco) * 100) * oferta.quantidade;
            loja.itens.set(oferta.id, { ...oferta, subtotal });
            loja.centavos += subtotal;
        }
    }
    return [...lojas.values()];
}

function versaoDaCesta(loja) {
    const valores = [...loja.itens.values()].map(item => [item.id, item.quantidade, item.preco]);
    return createHash('sha256').update(JSON.stringify(valores)).digest('hex');
}

module.exports = { adicionar, atualizar, remover, listar, comparar, versaoDaCesta, transacaoDaConta };

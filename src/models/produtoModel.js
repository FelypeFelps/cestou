
const conexao = require('./conexao');

async function listar(lojaId = null) {
    const filtro = lojaId === null ? '' : 'WHERE p.loja_id = ?';
    const parametros = lojaId === null ? [] : [lojaId];
    const [produtos] = await conexao.execute(
        `SELECT p.id, p.nome, p.marca, p.embalagem, p.preco, p.estoque, p.loja_id, c.loja_nome
         FROM produtos p LEFT JOIN contas c ON c.id = p.loja_id
         ${filtro}
         ORDER BY p.nome, p.marca, p.id`,
        parametros
    );

    return produtos;
}

async function buscarPorId(id, lojaId) {
    const [produtos] = await conexao.execute(
        'SELECT id, nome, marca, embalagem, preco, descricao, estoque FROM produtos WHERE id = ? AND loja_id = ?',
        [id, lojaId]
    );

    return produtos[0] || null;
}

async function cadastrar(produto, lojaId) {
    const [resultado] = await conexao.execute(
        `INSERT INTO produtos (nome, marca, embalagem, preco, descricao, estoque, loja_id, preco_atualizado_em)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
        [produto.nome, produto.marca, produto.embalagem, produto.preco.replace(',', '.'),
            produto.descricao || null, produto.estoque, lojaId]
    );
    return resultado.insertId;
}

async function atualizar(id, produto, lojaId, estoqueAnterior) {
    const preco = produto.preco.replace(',', '.');
    const [resultado] = await conexao.execute(
        `UPDATE produtos
         SET preco_atualizado_em = CASE WHEN preco <=> CAST(? AS DECIMAL(10,2))
             THEN preco_atualizado_em ELSE CURRENT_TIMESTAMP(3) END,
             nome = ?, marca = ?, embalagem = ?, preco = ?, descricao = ?, estoque = ?
         WHERE id = ? AND loja_id = ? AND estoque <=> ?`,
        [preco, produto.nome, produto.marca, produto.embalagem, preco, produto.descricao || null,
            produto.estoque, id, lojaId, estoqueAnterior]
    );
    return resultado.affectedRows;
}

async function excluir(id, lojaId) {
    const [resultado] = await conexao.execute(
        'DELETE FROM produtos WHERE id = ? AND loja_id = ?',
        [id, lojaId]
    );
    return resultado.affectedRows;
}

function obterComparacao() {
    const ofertas = [
        { loja: 'Mercadinho São José', preco: 24.90 },
        { loja: 'Mercadinho Bom Preço', preco: 26.49 },
        { loja: 'Comercial Santa Rita', preco: null }
    ];

    const menorPreco = Math.min(
        ...ofertas
            .filter(oferta => oferta.preco !== null)
            .map(oferta => oferta.preco)
    );

    return {
        nome: 'Arroz branco Tipo 1',
        embalagem: 'Pacote de 5 kg',
        ofertas,
        menorPreco
    };
}

module.exports = {
    listar,
    buscarPorId,
    cadastrar,
    atualizar,
    excluir,
    obterComparacao
};


const conexao = require('./conexao');

async function listar() {
    const [produtos] = await conexao.execute(
        'SELECT * FROM produtos ORDER BY nome, marca, id'
    );

    return produtos;
}

async function buscarPorId(id) {
    const [produtos] = await conexao.execute(
        'SELECT * FROM produtos WHERE id = ?',
        [id]
    );

    return produtos[0] || null;
}

async function cadastrar(produto) {
    const [resultado] = await conexao.execute(
        'INSERT INTO produtos (nome, marca, embalagem) VALUES (?, ?, ?)',
        [produto.nome, produto.marca, produto.embalagem]
    );

    return resultado.insertId;
}

async function atualizar(id, produto) {
    const [resultado] = await conexao.execute(
        'UPDATE produtos SET nome = ?, marca = ?, embalagem = ? WHERE id = ?',
        [produto.nome, produto.marca, produto.embalagem, id]
    );

    return resultado.affectedRows;
}

async function excluir(id) {
    const [resultado] = await conexao.execute(
        'DELETE FROM produtos WHERE id = ?',
        [id]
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


const conexao = require('./conexao');

const camposLoja = [
    'loja_nome',
    'loja_logo',
    'loja_bairro',
    'loja_endereco',
    'loja_whatsapp',
    'loja_latitude',
    'loja_longitude',
    'loja_horarios',
    'loja_pagamentos',
    'loja_aceita_retirada',
    'loja_aceita_entrega'
];

async function cadastrar(dados, senhaHash) {
    const valores = [
        dados.tipo,
        dados.nome,
        dados.email,
        senhaHash,
        ...camposLoja.map(campo => dados[campo] ?? null)
    ];

    const marcadores = valores.map(() => '?').join(', ');

    const [resultado] = await conexao.execute(
        'INSERT INTO contas (tipo, nome, email, senha_hash, ' +
        camposLoja.join(', ') + ') VALUES (' + marcadores + ')',
        valores
    );

    return {
        id: resultado.insertId,
        tipo: dados.tipo,
        nome: dados.nome,
        email: dados.email
    };
}

async function buscarPorEmail(email) {
    const [contas] = await conexao.execute(
        'SELECT id, tipo, nome, email, senha_hash FROM contas WHERE email = ?',
        [email]
    );

    return contas[0] || null;
}

async function buscarLoja(id) {
    const [contas] = await conexao.execute(
        'SELECT ' + camposLoja.join(', ') +
        " FROM contas WHERE id = ? AND tipo = 'loja'",
        [id]
    );

    return contas[0] || null;
}

async function atualizarLoja(id, dados) {
    const [resultado] = await conexao.execute(
        'UPDATE contas SET ' +
        camposLoja.map(campo => campo + ' = ?').join(', ') +
        " WHERE id = ? AND tipo = 'loja'",
        [...camposLoja.map(campo => dados[campo] ?? null), id]
    );

    return resultado.affectedRows;
}

module.exports = {
    cadastrar,
    buscarPorEmail,
    buscarLoja,
    atualizarLoja
};
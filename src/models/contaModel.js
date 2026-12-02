const conexao = require('./conexao');

async function cadastrar(dados, senhaHash) {
    const [resultado] = await conexao.execute(
        'INSERT INTO contas (tipo, nome, email, senha_hash, loja_nome, loja_logo, loja_bairro, loja_endereco, loja_whatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
            dados.tipo, dados.nome, dados.email, senhaHash, dados.loja_nome, dados.loja_logo,
            dados.loja_bairro, dados.loja_endereco, dados.loja_whatsapp
        ]
    );

    return { id: resultado.insertId, ...dados };
}

async function buscarPorEmail(email) {
    const [contas] = await conexao.execute(
        'SELECT id, tipo, nome, email, senha_hash, loja_nome, loja_logo, loja_bairro, loja_endereco, loja_whatsapp FROM contas WHERE email = ?',
        [email]
    );

    return contas[0] || null;
}

module.exports = { cadastrar, buscarPorEmail };

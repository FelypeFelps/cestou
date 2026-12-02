const conexao = require('./conexao');

const colunasLoja = `
    c.id, c.loja_nome, c.loja_logo, c.loja_bairro, c.loja_endereco, c.loja_whatsapp
`;
const ofertasPublicas = `
    FROM produtos p
    INNER JOIN contas c ON c.id = p.loja_id AND c.tipo = 'loja'
`;
const textoDoProduto = `
    CONVERT(CONCAT_WS(' ', p.nome, p.marca, p.embalagem) USING utf8mb4) COLLATE utf8mb4_unicode_ci
`;

function conter(texto) {
    return '%' + texto.replace(/[!%_]/g, '!$&') + '%';
}

async function buscarCatalogo(busca) {
    const [produtos] = await conexao.execute(
        `SELECT MIN(p.id) AS id, MIN(p.nome) AS nome, MIN(p.marca) AS marca,
                MIN(p.embalagem) AS embalagem, COUNT(DISTINCT p.loja_id) AS totalLojas
         ${ofertasPublicas}
         WHERE p.preco IS NOT NULL AND ${textoDoProduto} LIKE ? ESCAPE '!'
         GROUP BY CONVERT(p.nome USING utf8mb4) COLLATE utf8mb4_unicode_ci,
                  CONVERT(p.marca USING utf8mb4) COLLATE utf8mb4_unicode_ci,
                  CONVERT(p.embalagem USING utf8mb4) COLLATE utf8mb4_unicode_ci
         ORDER BY nome, marca, embalagem`,
        [conter(busca)]
    );
    return produtos;
}

async function buscarProdutoPublico(id) {
    const [produtos] = await conexao.execute(
        `SELECT p.id, p.nome, p.marca, p.embalagem
         ${ofertasPublicas}
         WHERE p.id = ? AND p.preco IS NOT NULL`,
        [id]
    );
    return produtos[0] || null;
}

async function buscarOfertas(produto) {
    const [ofertas] = await conexao.execute(
        `SELECT ${colunasLoja}, p.preco, p.descricao
         ${ofertasPublicas}
         WHERE p.preco IS NOT NULL
           AND CONVERT(p.nome USING utf8mb4) COLLATE utf8mb4_unicode_ci = ?
           AND CONVERT(p.marca USING utf8mb4) COLLATE utf8mb4_unicode_ci = ?
           AND CONVERT(p.embalagem USING utf8mb4) COLLATE utf8mb4_unicode_ci = ?
         ORDER BY p.preco, c.loja_nome, p.id`,
        [produto.nome, produto.marca, produto.embalagem]
    );
    const porLoja = new Map();
    for (const oferta of ofertas) {
        if (!porLoja.has(oferta.id)) {
            porLoja.set(oferta.id, oferta);
        }
    }
    return [...porLoja.values()];
}

async function listarLojas({ busca, bairro }) {
    const [lojas] = await conexao.execute(
        `SELECT ${colunasLoja}
         FROM contas c
         WHERE c.tipo = 'loja'
           AND (? = '' OR CONVERT(c.loja_bairro USING utf8mb4)
                         COLLATE utf8mb4_unicode_ci LIKE ? ESCAPE '!')
           AND (CONVERT(CONCAT_WS(' ', c.loja_nome, c.loja_endereco) USING utf8mb4)
                      COLLATE utf8mb4_unicode_ci LIKE ? ESCAPE '!'
                OR EXISTS (
                    SELECT 1 FROM produtos p
                    WHERE p.loja_id = c.id AND p.preco IS NOT NULL
                      AND ${textoDoProduto} LIKE ? ESCAPE '!'
                ))
         ORDER BY c.loja_nome, c.id`,
        [bairro, conter(bairro), conter(busca), conter(busca)]
    );
    return lojas;
}

async function buscarLoja(id) {
    const [lojas] = await conexao.execute(
        `SELECT ${colunasLoja} FROM contas c WHERE c.id = ? AND c.tipo = 'loja'`,
        [id]
    );
    return lojas[0] || null;
}

async function listarProdutosDaLoja(id) {
    const [produtos] = await conexao.execute(
        `SELECT id, nome, marca, embalagem, preco, descricao
         FROM produtos
         WHERE loja_id = ? AND preco IS NOT NULL
         ORDER BY nome, marca, embalagem, id`,
        [id]
    );
    return produtos;
}

module.exports = {
    buscarCatalogo,
    buscarProdutoPublico,
    buscarOfertas,
    listarLojas,
    buscarLoja,
    listarProdutosDaLoja
};

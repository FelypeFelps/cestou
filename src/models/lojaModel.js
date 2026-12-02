const conexao = require('./conexao');
const {
    expressaoProduto,
    parametroProduto,
    expressaoBuscaProduto
} = require('./produtoIdentidade');

const colunasLoja = `
    c.id, c.loja_nome, c.loja_logo, c.loja_bairro,
    c.loja_endereco, c.loja_whatsapp,
    c.loja_latitude, c.loja_longitude,
    c.loja_horarios, c.loja_pagamentos,
    c.loja_aceita_retirada, c.loja_aceita_entrega
`;

const colunasAvaliacoes = `
    ROUND(av.media, 1) AS avaliacao_media,
    COALESCE(av.total, 0) AS avaliacao_total
`;

const juntarAvaliacoes = `
    LEFT JOIN (
        SELECT
            p.loja_id,
            AVG(a.nota) AS media,
            COUNT(a.id) AS total
        FROM avaliacoes a
        INNER JOIN pedidos p ON p.id = a.pedido_id
        GROUP BY p.loja_id
    ) av ON av.loja_id = c.id
`;

const ofertasPublicas = `
    FROM produtos p
    INNER JOIN contas c ON c.id = p.loja_id AND c.tipo = 'loja'
`;

const textoDoProduto = expressaoBuscaProduto('p');

const filtroProduto = `${textoDoProduto} LIKE ${parametroProduto('embalagem')} ESCAPE '!'`;

const camposProduto = ['nome', 'marca', 'embalagem'];

const identidade = camposProduto.map(
    campo => expressaoProduto('p', campo)
);

const mesmoProduto = camposProduto
    .map((campo, indice) =>
        `${identidade[indice]} = ${parametroProduto(campo)}`
    )
    .join(' AND ');

function conter(texto) {
    return '%' + texto.replace(/[!%_]/g, '!$&') + '%';
}

async function buscarCatalogo(busca, { categoria = '', sugestoes = false } = {}) {
    const parametros = [conter(busca)];
    if (categoria) parametros.push(categoria);

    const [produtos] = await conexao.execute(
        `SELECT produto.id, produto.nome, produto.marca,
                produto.embalagem, catalogo.totalLojas
         FROM produtos produto
         JOIN (
             SELECT MIN(p.id) AS id,
                    COUNT(DISTINCT p.loja_id) AS totalLojas,
                    COUNT(DISTINCT CASE WHEN p.estoque IS NULL OR p.estoque > 0 THEN p.loja_id END) AS lojasDisponiveis
             ${ofertasPublicas}
             WHERE p.preco IS NOT NULL AND ${filtroProduto}
             GROUP BY ${identidade.join(', ')}
             ${categoria ? 'HAVING MAX(p.categoria = ?) = 1' : ''}
         ) catalogo ON catalogo.id = produto.id
         ORDER BY ${sugestoes ? 'catalogo.lojasDisponiveis DESC, catalogo.totalLojas DESC,' : ''}
                  produto.nome, produto.marca, produto.embalagem, produto.id
         ${sugestoes ? 'LIMIT 6' : ''}`,
        parametros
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
        `SELECT ${colunasLoja},
                ${colunasAvaliacoes},
                p.preco, p.descricao, p.estoque,
                p.preco_atualizado_em
         ${ofertasPublicas}
         ${juntarAvaliacoes}
         WHERE p.preco IS NOT NULL AND ${mesmoProduto}
         ORDER BY (p.estoque <=> 0), p.preco,
                  c.loja_nome, p.id`,
        camposProduto.map(campo => produto[campo])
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
        `SELECT ${colunasLoja}, ${colunasAvaliacoes}
         FROM contas c
         ${juntarAvaliacoes}
         WHERE c.tipo = 'loja'
           AND (? = '' OR CONVERT(c.loja_bairro USING utf8mb4)
                         COLLATE utf8mb4_unicode_ci LIKE ? ESCAPE '!')
           AND (CONVERT(CONCAT_WS(' ', c.loja_nome, c.loja_endereco) USING utf8mb4)
                      COLLATE utf8mb4_unicode_ci LIKE ? ESCAPE '!'
                OR EXISTS (
                    SELECT 1 FROM produtos p
                    WHERE p.loja_id = c.id AND p.preco IS NOT NULL
                      AND (p.estoque IS NULL OR p.estoque > 0)
                      AND ${filtroProduto}
                ))
         ORDER BY c.loja_nome, c.id`,
        [bairro, conter(bairro), conter(busca), conter(busca)]
    );

    return lojas;
}

async function buscarLoja(id) {
    const [lojas] = await conexao.execute(
        `SELECT ${colunasLoja}
         FROM contas c
         WHERE c.id = ? AND c.tipo = 'loja'`,
        [id]
    );

    return lojas[0] || null;
}

async function listarProdutosDaLoja(id) {
    const [produtos] = await conexao.execute(
        `SELECT id, nome, marca, embalagem, preco,
                descricao, estoque, preco_atualizado_em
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

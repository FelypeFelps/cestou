const { open, unlink } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const criarClienteHttp = require('./cliente-http');

const lojas = [
    {
        nome: 'Aurora Cestou (Demonstração)', email: 'aurora@demo.cestou.test',
        bairro: 'Bairro fictício Aurora', latitude: '-5.817500', longitude: '-46.140200',
        precos: ['6,29', '7,89', '14,50', '4,49'], estoques: [16, 9, 14, 20]
    },
    {
        nome: 'Cajueiro Cestou (Demonstração)', email: 'cajueiro@demo.cestou.test',
        bairro: 'Bairro fictício Cajueiro', latitude: '-5.829200', longitude: '-46.149500',
        precos: ['6,59', '7,35', '12,90', '4,65'], estoques: [10, 0, 12, 6]
    },
    {
        nome: 'Ipê Cestou (Demonstração)', email: 'ipe@demo.cestou.test',
        bairro: 'Bairro fictício Ipê', latitude: '-5.809700', longitude: '-46.129400',
        precos: ['5,99', '8,20', '13,75', '4,25'], estoques: [8, 12, 0, 18]
    }
];
const produtos = [
    { nome: 'Arroz tipo 1 (Demo)', marca: 'Cestou Demo', embalagem: '1 kg' },
    { nome: 'Feijão carioca (Demo)', marca: 'Cestou Demo', embalagem: '1 kg' },
    { nome: 'Café torrado (Demo)', marca: 'Cestou Demo', embalagem: '500 g' },
    { nome: 'Açúcar cristal (Demo)', marca: 'Cestou Demo', embalagem: '1 kg' }
];

function origemLocal(valor) {
    const url = new URL(valor);
    if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
        url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
        throw new Error('CESTOU_DEMO_URL deve ser a origem HTTP local do Cestou, sem caminho.');
    }
    return url;
}

function redirecionouParaProdutos(resposta) {
    return [302, 303].includes(resposta.status) && resposta.destino === '/produtos';
}

async function acessarLoja(origem, loja, senha) {
    const requisitar = criarClienteHttp(origem);
    const credenciais = { tipo: 'loja', email: loja.email, senha };
    const login = await requisitar('/conta/entrar', credenciais);
    if (login.status === 401) {
        const cadastro = await requisitar('/conta/cadastro', {
            ...credenciais,
            nome: 'Operador de demonstração Cestou',
            loja_nome: loja.nome,
            loja_bairro: loja.bairro,
            loja_latitude: loja.latitude,
            loja_longitude: loja.longitude
        });
        if (cadastro.status === 409) {
            throw new Error('A conta ' + loja.email + ' já existe. Use a senha original da carga.');
        }
        if (!redirecionouParaProdutos(cadastro)) {
            throw new Error('O cadastro de ' + loja.nome + ' falhou (HTTP ' + cadastro.status + ').');
        }
    } else if (!redirecionouParaProdutos(login)) {
        throw new Error('Não foi possível entrar em ' + loja.nome + ' (HTTP ' + login.status + ').');
    }

    const perfil = await requisitar('/conta');
    if (perfil.status !== 200 || !perfil.texto.includes(loja.nome) || !perfil.texto.includes(loja.email)) {
        throw new Error('O perfil de ' + loja.email + ' não corresponde à loja de demonstração.');
    }
    return requisitar;
}

function produtosDaLoja(html) {
    const corpo = html.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? '';
    const linhas = [...corpo.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    return linhas.map(([, linha]) => {
        const colunas = [...linha.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
        return colunas.slice(1, 4).map(([, texto]) => texto.replace(/<[^>]*>/g, '').trim());
    });
}

async function semearLoja(requisitar, loja) {
    const cadastro = await requisitar('/produtos/cadastrar');
    if (cadastro.status !== 200 || !cadastro.texto.includes('name="estoque"')) {
        throw new Error('O formulário de produtos com estoque não está disponível em ' + loja.nome + '.');
    }
    const listagem = await requisitar('/produtos');
    if (listagem.status !== 200 || !listagem.texto.includes('href="/produtos/cadastrar"')) {
        throw new Error('Não foi possível verificar os produtos de ' + loja.nome + '.');
    }
    const existentes = produtosDaLoja(listagem.texto);
    let inseridos = 0;
    for (const [indice, produto] of produtos.entries()) {
        const jaCadastrado = existentes.some(([nome, marca, embalagem]) =>
            nome === produto.nome && marca === produto.marca && embalagem === produto.embalagem);
        if (jaCadastrado) continue;
        const resultado = await requisitar('/produtos/cadastrar', {
            ...produto,
            categoria: 'alimentos',
            descricao: 'Produto fictício da demonstração Cestou.',
            preco: loja.precos[indice],
            estoque: String(loja.estoques[indice])
        });
        if (!redirecionouParaProdutos(resultado)) {
            throw new Error('Não foi possível cadastrar ' + produto.nome + ' em ' + loja.nome +
                ' (HTTP ' + resultado.status + ').');
        }
        inseridos++;
    }
    console.log(loja.nome + ' — ' + inseridos + ' produtos novos, ' +
        (produtos.length - inseridos) + ' já cadastrados.');
}

async function executar() {
    const senha = process.env.CESTOU_DEMO_SENHA;
    if (!senha || senha.length < 8 || senha.length > 128) {
        throw new Error('Defina CESTOU_DEMO_SENHA com 8 a 128 caracteres.');
    }
    const url = origemLocal(process.env.CESTOU_DEMO_URL || 'http://127.0.0.1:3000');
    const verificar = criarClienteHttp(url.origin);
    const cadastro = await verificar('/conta/cadastro?tipo=loja');
    if (cadastro.status !== 200 || !cadastro.texto.includes('action="/conta/cadastro"') ||
        !cadastro.texto.includes('name="loja_latitude"') || !cadastro.texto.includes('name="loja_longitude"')) {
        throw new Error('Inicie a versão atual do Cestou no endereço informado antes de gerar a demonstração.');
    }
    const caminhoTrava = join(tmpdir(), 'cestou-demo-' + (url.port || '80') + '.lock');
    const trava = await open(caminhoTrava, 'wx').catch(erro => {
        if (erro.code !== 'EEXIST') throw erro;
        throw new Error('Já existe uma carga em execução ou pendente: ' + caminhoTrava);
    });
    try {
        const sessoes = [];
        for (const loja of lojas) sessoes.push(await acessarLoja(url.origin, loja, senha));
        for (const [indice, loja] of lojas.entries()) await semearLoja(sessoes[indice], loja);
    } finally {
        await trava.close();
        await unlink(caminhoTrava);
    }
}

executar().catch(erro => {
    console.error(erro.message);
    process.exitCode = 1;
});

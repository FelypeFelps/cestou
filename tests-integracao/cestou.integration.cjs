const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { readdir, readFile } = require('node:fs/promises');
const { join, resolve } = require('node:path');
const { setTimeout: aguardar } = require('node:timers/promises');
const { test } = require('node:test');
const mysql = require('mysql2/promise');
const criarClienteHttp = require('../scripts/cliente-http');

const raiz = resolve(__dirname, '..');

function configuracaoMySql() {
    const host = process.env.CESTOU_TEST_DB_HOST;
    const user = process.env.CESTOU_TEST_DB_USER;
    const password = process.env.CESTOU_TEST_DB_PASSWORD;
    const port = Number(process.env.CESTOU_TEST_DB_PORT || 3306);
    assert(host && user && password !== undefined,
        'Defina CESTOU_TEST_DB_HOST, CESTOU_TEST_DB_USER e CESTOU_TEST_DB_PASSWORD para a instância de teste.');
    assert(Number.isInteger(port) && port > 0 && port <= 65535, 'CESTOU_TEST_DB_PORT inválida.');
    return { host, user, password, port };
}

async function aplicarMigracoes(conexao, banco) {
    const pasta = join(raiz, 'database');
    const migracoes = (await readdir(pasta)).filter(nome => /^\d{3}-.*\.sql$/.test(nome)).sort();
    assert(migracoes.some(nome => nome.startsWith('003-')), 'A migração 003 deve estar disponível.');
    for (const arquivo of ['schema.sql', ...migracoes]) {
        const sql = await readFile(join(pasta, arquivo), 'utf8');
        // As migrações da aplicação usam o nome de produção. Remapeie-o apenas nesta instância de teste.
        await conexao.query(sql.replace(/\bcestou_p2\b/g, banco));
    }
}

function iniciarServidor(configuracao, banco) {
    // Intercepte o listen somente no processo filho para publicar uma porta efêmera de loopback.
    const codigo = `
        const { Server } = require('node:http');
        const listen = Server.prototype.listen;
        Server.prototype.listen = function (_port, callback) {
            this.once('listening', () => process.send(this.address().port));
            return listen.call(this, { host: '127.0.0.1', port: 0 }, callback);
        };
        require('./app.js');
    `;
    const processo = spawn(process.execPath, ['-e', codigo], {
        cwd: raiz,
        env: {
            ...process.env,
            DB_HOST: configuracao.host,
            DB_PORT: String(configuracao.port),
            DB_USER: configuracao.user,
            DB_PASSWORD: configuracao.password,
            DB_NAME: banco,
            PORT: '0'
        },
        stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
        windowsHide: true
    });
    const fechado = once(processo, 'close').catch(() => { });
    const pronto = new Promise((aceitar, rejeitar) => {
        const prazo = setTimeout(() => rejeitar(new Error('O aplicativo de teste não abriu uma porta.')), 8000);
        processo.once('message', porta => {
            clearTimeout(prazo);
            aceitar('http://127.0.0.1:' + porta);
        });
        processo.once('error', erro => {
            clearTimeout(prazo);
            rejeitar(erro);
        });
        processo.once('exit', codigo => {
            clearTimeout(prazo);
            rejeitar(new Error('O aplicativo de teste encerrou com o código ' + codigo + '.'));
        });
    });
    return {
        pronto,
        async parar() {
            if (processo.exitCode === null && processo.signalCode === null) processo.kill();
            await fechado;
        }
    };
}

function status(resposta, esperado) {
    assert.equal(resposta.status, esperado, resposta.caminho + ' retornou status inesperado.');
    return resposta.texto;
}

function redirecionamento(resposta, esperado) {
    assert([302, 303].includes(resposta.status), resposta.caminho + ' retornou HTTP ' + resposta.status + ' em vez de redirecionar.');
    if (esperado instanceof RegExp) assert.match(resposta.destino ?? '', esperado);
    else assert.equal(resposta.destino, esperado);
    return resposta.destino;
}

function linhaDaLoja(html, nome) {
    const linhas = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    const linha = linhas.find(([, texto]) => texto.includes(nome));
    assert(linha, 'A comparação não exibiu a loja ' + nome);
    return linha[1];
}

test('integra contas, estoque, preços, localização e pedidos em banco descartável', {
    skip: process.env.CESTOU_INTEGRATION !== '1' && 'Defina CESTOU_INTEGRATION=1 para aplicar o teste em um banco descartável.',
    timeout: 45000
}, async contexto => {
    const configuracao = configuracaoMySql();
    const banco = 'cestou_teste_' + randomBytes(8).toString('hex');
    const conexao = await mysql.createConnection({ ...configuracao, multipleStatements: true, connectTimeout: 5000 });
    let criado = false;
    let servidor;
    try {
        await conexao.query('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci', [banco]);
        criado = true;
        await aplicarMigracoes(conexao, banco);
        servidor = iniciarServidor(configuracao, banco);
        await verificarAplicacao(await servidor.pronto, conexao, contexto);
    } finally {
        try {
            await servidor?.parar();
        } finally {
            // Nunca derrube um banco fornecido pela configuração ou cuja criação falhou.
            try {
                if (criado) {
                    assert.match(banco, /^cestou_teste_[a-f0-9]{16}$/);
                    await conexao.query('DROP DATABASE ??', [banco]);
                }
            } finally {
                await conexao.end();
            }
        }
    }
});

async function verificarAplicacao(origem, conexao, contexto) {
    const visitante = criarClienteHttp(origem);
    const lojaA = criarClienteHttp(origem);
    const lojaB = criarClienteHttp(origem);
    const pessoa = criarClienteHttp(origem);
    const senha = randomBytes(12).toString('hex');
    const emailA = 'aurora@integracao.cestou.test';
    const emailB = 'cajueiro@integracao.cestou.test';
    const emailPessoa = 'pessoa@integracao.cestou.test';
    const nomeInicial = 'Aurora Integração';
    const nomeA = 'Aurora Atualizada Integração';
    const nomeB = 'Cajueiro Integração';
    const produto = { nome: 'Café Integração Cestou', marca: 'Marca Integração', descricao: 'Compra de teste.' };
    const pacoteA = { ...produto, embalagem: '500g', preco: '8,40', estoque: '7', categoria: 'alimentos' };
    const pacoteB = { ...produto, embalagem: '500 g', preco: '9,20', estoque: '8' };
    const coordenadas = { loja_latitude: '-5.812340', loja_longitude: '-46.143210' };

    const inicioSemOfertas = status(await visitante('/'), 200);
    assert.match(inicioSemOfertas, /As lojas ainda não publicaram ofertas/);
    assert.match(inicioSemOfertas, /action="\/comparacao" method="get"/);
    assert.match(inicioSemOfertas, /type="search" id="homeBusca" name="q"/);
    assert.match(inicioSemOfertas, /href="\/comparacao\?categoria=alimentos"/);

    redirecionamento(await visitante('/produtos/cadastrar'), '/conta/entrar?tipo=loja');
    redirecionamento(await visitante('/conta/editar'), /^\/conta\/entrar(?:\?|$)/);

    redirecionamento(await lojaA('/conta/cadastro', {
        tipo: 'loja', nome: 'Dona Aurora', email: emailA, senha, loja_nome: nomeInicial
    }), '/produtos');
    redirecionamento(await lojaB('/conta/cadastro', {
        tipo: 'loja', nome: 'Dono Cajueiro', email: emailB, senha, loja_nome: nomeB
    }), '/produtos');
    redirecionamento(await pessoa('/conta/cadastro', {
        tipo: 'pessoa', nome: 'Cliente Integração', email: emailPessoa, senha
    }), '/');

    status(await visitante('/conta/entrar', { tipo: 'pessoa', email: emailA, senha }), 401);
    status(await pessoa('/produtos/cadastrar', pacoteA), 403);
    status(await pessoa('/conta/editar'), 403);
    redirecionamento(await lojaB('/conta/sair', {}), '/');
    redirecionamento(await lojaB('/conta'), '/conta/entrar');
    redirecionamento(await lojaB('/conta/entrar', { tipo: 'loja', email: emailB, senha }), '/produtos');
    const editarPerfil = status(await lojaA('/conta/editar'), 200);
    assert.match(editarPerfil, /name="loja_latitude"/);
    assert.match(editarPerfil, /name="loja_longitude"/);
    const novoPerfil = {
        nome: 'Dona Aurora', loja_nome: nomeA, loja_bairro: 'Bairro Integração',
        loja_endereco: 'Rua Fictícia, 10', ...coordenadas
    };
    status(await lojaA('/conta/editar', { ...novoPerfil, loja_longitude: '' }), 400);
    redirecionamento(await lojaA('/conta/editar', novoPerfil), '/conta');
    assert(status(await lojaA('/conta'), 200).includes(nomeA));

    const [[contaA]] = await conexao.execute(
        'SELECT id, loja_nome, loja_latitude, loja_longitude FROM contas WHERE email = ?', [emailA]);
    const [[contaB]] = await conexao.execute('SELECT id FROM contas WHERE email = ?', [emailB]);
    assert.equal(contaA.loja_nome, nomeA);
    assert.equal(Number(contaA.loja_latitude), Number(coordenadas.loja_latitude));
    assert.equal(Number(contaA.loja_longitude), Number(coordenadas.loja_longitude));
    const diretorio = status(await visitante('/onde-tem'), 200);
    assert(diretorio.includes(nomeA) && diretorio.includes(nomeB));
    assert.match(diretorio, /data-(?:latitude|lat)="-5\.81234(?:0)?"/);
    assert.match(diretorio, /data-(?:longitude|lng|lon)="-46\.14321(?:0)?"/);

    status(await lojaA('/produtos/cadastrar', { ...pacoteA, estoque: '-1' }), 400);
    status(await lojaA('/produtos/cadastrar', { ...pacoteA, categoria: 'invalida' }), 400);
    redirecionamento(await lojaA('/produtos/cadastrar', pacoteA), '/produtos');
    redirecionamento(await lojaB('/produtos/cadastrar', pacoteB), '/produtos');
    const ofertaA = await ofertaDaLoja(contaA.id);
    const ofertaB = await ofertaDaLoja(contaB.id);
    assert(ofertaA.atualizacao && ofertaB.atualizacao, 'Ofertas novas precisam de data de preço.');
    status(await lojaB('/produtos/editar/' + ofertaA.id), 404);
    status(await lojaB('/produtos/editar/' + ofertaA.id, pacoteB), 404);
    status(await lojaB('/produtos/excluir/' + ofertaA.id, {}), 404);

    const comparar = '/comparacao?produto=' + ofertaA.id;
    const inicioComOfertas = status(await visitante('/'), 200);
    assert.match(inicioComOfertas, /Sugestões de produtos/);
    assert(inicioComOfertas.includes('href="' + comparar + '"'));
    assert.match(linhaDaLoja(inicioComOfertas, nomeA), /8,40[\s\S]*Menor preço/i);
    assert.match(linhaDaLoja(inicioComOfertas, nomeB), /9,20/);

    const alimentos = status(await visitante('/comparacao?categoria=alimentos&q=cafe'), 200);
    assert.match(linhaDaLoja(alimentos, nomeA), /8,40/);
    assert.match(linhaDaLoja(alimentos, nomeB), /9,20/,
        'A categoria filtra o catálogo e a comparação mantém todas as lojas que vendem o mesmo produto.');
    const bebidas = status(await visitante('/comparacao?categoria=bebidas'), 200);
    assert.match(bebidas, /Nenhum produto publicado nesta categoria/);
    assert.doesNotMatch(bebidas, /Café Integração Cestou/);

    let comparacao = status(await visitante(comparar), 200);
    assert.match(linhaDaLoja(comparacao, nomeA), /8,40[\s\S]*Menor preço/i);
    assert.match(linhaDaLoja(comparacao, nomeB), /9,20/);
    assert.match(linhaDaLoja(comparacao, nomeA), /<time\b[^>]*datetime="/);

    await aguardar(1100);
    const editarB = '/produtos/editar/' + ofertaB.id;
    const precoAlterado = { ...pacoteB, preco: '7,50' };
    redirecionamento(await lojaB(editarB, precoAlterado), '/produtos');
    const precoNovo = await ofertaDaLoja(contaB.id);
    assert(precoNovo.atualizacao > ofertaB.atualizacao, 'Alterar preço deve atualizar a data.');
    comparacao = status(await visitante(comparar), 200);
    assert.match(linhaDaLoja(comparacao, nomeB), /7,50[\s\S]*Menor preço/i);

    await aguardar(1100);
    redirecionamento(await lojaB(editarB, { ...precoAlterado, estoque: '0' }), '/produtos');
    const semEstoque = await ofertaDaLoja(contaB.id);
    assert.equal(semEstoque.estoque, 0);
    assert.equal(semEstoque.atualizacao, precoNovo.atualizacao, 'Editar só o estoque não altera a data do preço.');
    comparacao = status(await visitante(comparar), 200);
    assert.match(linhaDaLoja(comparacao, nomeB), /sem estoque|indispon[ií]vel|esgotado/i);
    assert.doesNotMatch(linhaDaLoja(comparacao, nomeB), /Menor preço/i);
    assert.match(linhaDaLoja(comparacao, nomeA), /Menor preço/i);
    const inicioSemEstoque = status(await visitante('/'), 200);
    assert.match(linhaDaLoja(inicioSemEstoque, nomeB), /7,50[\s\S]*Sem estoque/i);
    assert.doesNotMatch(linhaDaLoja(inicioSemEstoque, nomeB), /Menor preço/i);
    assert.match(linhaDaLoja(inicioSemEstoque, nomeA), /8,40[\s\S]*Menor preço/i);
    const disponiveis = status(await visitante('/onde-tem?q=' + encodeURIComponent(produto.nome)), 200);
    assert(disponiveis.includes(nomeA) && !disponiveis.includes(nomeB));

    redirecionamento(await pessoa('/minha-lista/itens', { produto: String(ofertaA.id) }), '/minha-lista');
    const lista = status(await pessoa('/minha-lista'), 200);
    assert(lista.includes(produto.nome));
    const item = lista.match(/action="\/minha-lista\/itens\/(\d+)"/)?.[1];
    assert(item, 'A lista precisa exibir o controle de quantidade do item.');
    redirecionamento(await pessoa('/minha-lista/itens/' + item, { quantidade: '2' }), '/minha-lista');
    const confirmar = '/minha-lista/confirmar/' + contaA.id;
    const revisao = status(await pessoa(confirmar), 200);
    const versao = revisao.match(/name="versao"\s+value="([^"]+)"/)?.[1];
    assert(versao, 'A revisão deve conter a versão do pedido.');
    const pedido = redirecionamento(await pessoa(confirmar, { recebimento: 'retirada', versao }), /^\/pedidos\/\d+$/);
    assert(status(await pessoa(pedido), 200).includes(produto.nome));
    status(await lojaB(pedido), 404);
    assert.equal((await ofertaDaLoja(contaA.id)).estoque, 5);
    status(await lojaA('/produtos/editar/' + ofertaA.id, { ...pacoteA, estoque_anterior: '7' }), 409);
    assert.equal((await ofertaDaLoja(contaA.id)).estoque, 5);
    status(await pessoa(pedido + '/status', { anterior: 'recebido', status: 'cancelado' }), 403);
    redirecionamento(await lojaA(pedido + '/status', { anterior: 'recebido', status: 'cancelado' }), pedido);
    assert.match(status(await pessoa(pedido), 200), /Cancelado/);
    assert.equal((await ofertaDaLoja(contaA.id)).estoque, 7);
    status(await lojaA(pedido + '/status', { anterior: 'recebido', status: 'cancelado' }), 409);
    assert.equal((await ofertaDaLoja(contaA.id)).estoque, 7);

    await contexto.test('apenas um cliente consegue confirmar a compra da última unidade', async () => {
        const outroCliente = criarClienteHttp(origem);
        redirecionamento(await outroCliente('/conta/cadastro', {
            tipo: 'pessoa', nome: 'Segundo Cliente Integração',
            email: 'segunda-pessoa@integracao.cestou.test', senha
        }), '/');
        redirecionamento(await lojaA('/produtos/editar/' + ofertaA.id, { ...pacoteA, estoque: '1' }), '/produtos');
        assert.equal((await ofertaDaLoja(contaA.id)).estoque, 1);

        const clientes = [pessoa, outroCliente];
        const versoes = [];
        for (const cliente of clientes) {
            redirecionamento(await cliente('/minha-lista/itens', { produto: String(ofertaA.id) }), '/minha-lista');
            const revisao = status(await cliente(confirmar), 200);
            const versao = revisao.match(/name="versao"\s+value="([^"]+)"/)?.[1];
            assert(versao, 'Ambos os clientes devem poder revisar a compra antes de confirmar.');
            versoes.push(versao);
        }

        const respostas = await Promise.all(clientes.map((cliente, indice) =>
            cliente(confirmar, { recebimento: 'retirada', versao: versoes[indice] })));
        const destinos = respostas.map(resposta =>
            redirecionamento(resposta, /^\/(?:pedidos\/\d+|minha-lista\?aviso=alterada)$/));
        assert.equal(destinos.filter(destino => destino.startsWith('/pedidos/')).length, 1);
        assert(destinos.includes('/minha-lista?aviso=alterada'));
        assert.equal((await ofertaDaLoja(contaA.id)).estoque, 0);

        const [[{ total }]] = await conexao.execute('SELECT COUNT(*) AS total FROM pedidos WHERE loja_id = ?', [contaA.id]);
        assert.equal(total, 2, 'A compra concorrente deve salvar um único pedido além do pedido já cancelado.'); const indiceVencedor = destinos.findIndex(
            destino => destino.startsWith('/pedidos/')
        );

        const clienteVencedor = clientes[indiceVencedor];
        const clientePerdedor = clientes[1 - indiceVencedor];
        const pedidoConcluido = destinos[indiceVencedor];

        const avaliar = pedidoConcluido.replace(
            '/pedidos/', '/avaliacoes/'
        );

        const dadosAvaliacao = {
            nota: '5',
            comentario: 'Compra de teste de integracao.'
        };

        // Impede avaliacoes sem autorizacao.
        redirecionamento(
            await visitante(avaliar, dadosAvaliacao),
            '/conta/entrar'
        );

        status(await lojaA(avaliar, dadosAvaliacao), 403);
        status(await clientePerdedor(avaliar, dadosAvaliacao), 404);
        status(await clienteVencedor(avaliar, dadosAvaliacao), 409);

        // Conclui o pedido.
        redirecionamento(
            await lojaA(pedidoConcluido + '/status', {
                anterior: 'recebido',
                status: 'preparando'
            }),
            pedidoConcluido
        );

        redirecionamento(
            await lojaA(pedidoConcluido + '/status', {
                anterior: 'preparando',
                status: 'pronto_retirada'
            }),
            pedidoConcluido
        );

        redirecionamento(
            await lojaA(pedidoConcluido + '/status', {
                anterior: 'pronto_retirada',
                status: 'concluido'
            }),
            pedidoConcluido
        );

        // Valida a interface de avaliacao.
        const paginaPedido = status(
            await clienteVencedor(pedidoConcluido), 200
        );

        assert.match(paginaPedido, /name="nota"/);

        // Rejeita notas invalidas.
        status(
            await clienteVencedor(avaliar, { nota: '6' }),
            400
        );

        // Registra uma avaliacao valida.
        redirecionamento(
            await clienteVencedor(avaliar, dadosAvaliacao),
            pedidoConcluido
        );

        // Impede avaliacoes duplicadas.
        status(
            await clienteVencedor(avaliar, dadosAvaliacao),
            409
        );

        // Confere a persistencia no banco.
        const pedidoId = Number(
            pedidoConcluido.split('/').pop()
        );

        const [avaliacoes] = await conexao.execute(
            'SELECT nota, comentario FROM avaliacoes WHERE pedido_id = ?',
            [pedidoId]
        );

        assert.equal(avaliacoes.length, 1);
        assert.equal(Number(avaliacoes[0].nota), 5);
        assert.equal(
            avaliacoes[0].comentario,
            dadosAvaliacao.comentario
        );

        // Confere a avaliacao publica da loja.
        const detalhes = status(
            await visitante('/detalhes-loja/' + contaA.id),
            200
        );

        assert(detalhes.includes(dadosAvaliacao.comentario));

        // Confere a ordenacao por avaliacao.
        const lojasAvaliadas = status(
            await visitante('/onde-tem?ordenar=avaliacao'),
            200
        );

        assert(lojasAvaliadas.includes(nomeA));
        assert(lojasAvaliadas.includes(nomeB));

        assert(
            lojasAvaliadas.indexOf(nomeA) <
            lojasAvaliadas.indexOf(nomeB)
        );

        assert.match(lojasAvaliadas, /5,0/);
        assert.match(lojasAvaliadas, /Sem avalia/);

        const comparacaoAvaliada = status(
            await visitante(comparar + '&ordenar=avaliacao'),
            200
        );

        assert.match(
            linhaDaLoja(comparacaoAvaliada, nomeA),
            /5,0/
        );

        assert.match(
            linhaDaLoja(comparacaoAvaliada, nomeB),
            /Sem avalia/
        );
    });

    async function ofertaDaLoja(lojaId) {
        const [ofertas] = await conexao.execute(
            `SELECT id, estoque, DATE_FORMAT(preco_atualizado_em, '%Y-%m-%d %H:%i:%s') AS atualizacao
             FROM produtos WHERE loja_id = ? AND nome = ?`,
            [lojaId, produto.nome]);
        assert.equal(ofertas.length, 1);
        return ofertas[0];
    }
}

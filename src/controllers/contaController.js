const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const contaModel = require('../models/contaModel');
const { iniciarSessao, encerrarSessao } = require('../middlewares/contaSessao');

const calcularHash = promisify(scrypt);
const CONFIG_SCRYPT = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const HASH_DE_VERIFICACAO = '00'.repeat(16) + ':' + '00'.repeat(64);
const TIPOS_CONTA = new Set(['pessoa', 'loja']);
const JANELA_TENTATIVAS = 15 * 60 * 1000;
const tentativas = new Map();

setInterval(() => {
    const agora = Date.now();
    for (const [chave, tentativa] of tentativas) {
        if (tentativa.expira <= agora) {
            tentativas.delete(chave);
        }
    }
}, JANELA_TENTATIVAS).unref();

function limitouTentativas(req, res, acao, limite) {
    const chave = acao + ':' + req.ip;
    const agora = Date.now();
    let tentativa = tentativas.get(chave);

    if (!tentativa || tentativa.expira <= agora) {
        tentativa = { total: 0, expira: agora + JANELA_TENTATIVAS };
        tentativas.set(chave, tentativa);
    }

    if (tentativa.total >= limite) {
        res.set('Retry-After', String(Math.ceil((tentativa.expira - agora) / 1000)));
        return true;
    }

    tentativa.total++;
    return false;
}

function texto(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
}


function dadosLoja(body = {}) {
    return {
        loja_nome: texto(body.loja_nome),
        loja_logo: texto(body.loja_logo),
        loja_bairro: texto(body.loja_bairro),
        loja_endereco: texto(body.loja_endereco),
        loja_whatsapp: texto(body.loja_whatsapp),
        loja_latitude: texto(body.loja_latitude),
        loja_longitude: texto(body.loja_longitude),

        loja_horarios: texto(body.loja_horarios),
        loja_pagamentos: texto(body.loja_pagamentos),
        loja_aceita_retirada: texto(body.loja_aceita_retirada),
        loja_aceita_entrega: texto(body.loja_aceita_entrega),

        coordenadasMalformadas: [
            body.loja_latitude,
            body.loja_longitude
        ].some(valor =>
            valor !== undefined && typeof valor !== 'string'
        ),

        informacoesComerciaisMalformadas: [
            body.loja_horarios,
            body.loja_pagamentos,
            body.loja_aceita_retirada,
            body.loja_aceita_entrega
        ].some(valor =>
            valor !== undefined && typeof valor !== 'string'
        )
    };
}

function dadosCadastro(body = {}) {
    return {
        tipo: texto(body.tipo),
        nome: texto(body.nome),
        email: texto(body.email).toLowerCase(),
        ...dadosLoja(body)
    };
}

function emailValido(email) {
    return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizarLogo(valor) {
    if (!valor || valor.length > 2048 || !/^https?:\/\//i.test(valor)) {
        return null;
    }

    try {
        const url = new URL(valor);
        if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password &&
            url.href.length <= 2048) {
            return url.href;
        }
    } catch {
        return null;
    }

    return null;
}

function normalizarWhatsapp(valor) {
    if (!valor || !/^\+?[\d(). -]+$/.test(valor)) {
        return null;
    }

    let numero = valor.replace(/\D/g, '');
    if (numero.length === 10 || numero.length === 11) {
        numero = '55' + numero;
    }

    return /^55[1-9]\d{9,10}$/.test(numero) ? numero : null;
}

function normalizarCoordenada(valor, limite) {
    const decimal = valor.replace(',', '.');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(decimal)) {
        return null;
    }

    const coordenada = Number(decimal);
    return Number.isFinite(coordenada) && Math.abs(coordenada) <= limite ? coordenada.toFixed(6) : null;
}


function normalizarRecebimento(valor) {
    if (valor === '1') return 1;
    if (valor === '0') return 0;
    return null;
}

function normalizarLoja(dados) {
    return {
        loja_nome: dados.loja_nome || null,
        loja_logo: normalizarLogo(dados.loja_logo),
        loja_bairro: dados.loja_bairro || null,
        loja_endereco: dados.loja_endereco || null,
        loja_whatsapp: normalizarWhatsapp(dados.loja_whatsapp),
        loja_latitude: normalizarCoordenada(dados.loja_latitude, 90),
        loja_longitude: normalizarCoordenada(dados.loja_longitude, 180),

        loja_horarios: dados.loja_horarios || null,
        loja_pagamentos: dados.loja_pagamentos || null,
        loja_aceita_retirada: normalizarRecebimento(
            dados.loja_aceita_retirada
        ),
        loja_aceita_entrega: normalizarRecebimento(
            dados.loja_aceita_entrega
        )
    };
}


function validarCadastro(dados, senha) {
    if (!TIPOS_CONTA.has(dados.tipo)) {
        return 'Selecione o tipo de conta.';
    }
    if (!dados.nome || dados.nome.length > 120) {
        return 'Informe um nome de até 120 caracteres.';
    }
    if (!emailValido(dados.email)) {
        return 'Informe um e-mail válido.';
    }
    if (senha.length < 8 || senha.length > 128) {
        return 'A senha deve ter entre 8 e 128 caracteres.';
    }
    return dados.tipo === 'loja' ? validarLoja(dados) : null;
}


function validarLoja(dados) {
    if (!dados.loja_nome || dados.loja_nome.length > 150) {
        return 'Informe um nome de loja de até 150 caracteres.';
    }

    if (dados.loja_logo && !normalizarLogo(dados.loja_logo)) {
        return 'Informe um link de imagem começando com http:// ou https://.';
    }

    if (dados.loja_bairro.length > 100 ||
        dados.loja_endereco.length > 200) {
        return 'Confira o tamanho do bairro e do endereço informados.';
    }

    if (dados.loja_whatsapp &&
        !normalizarWhatsapp(dados.loja_whatsapp)) {
        return 'Informe um WhatsApp brasileiro com DDD.';
    }

    if (dados.coordenadasMalformadas) {
        return 'Informe uma latitude e uma longitude válidas.';
    }

    if (Boolean(dados.loja_latitude) !==
        Boolean(dados.loja_longitude)) {
        return 'Preencha a latitude e a longitude juntas.';
    }

    if (dados.loja_latitude &&
        (normalizarCoordenada(dados.loja_latitude, 90) === null ||
            normalizarCoordenada(dados.loja_longitude, 180) === null)) {
        return 'Informe uma latitude de -90 a 90 e uma longitude de -180 a 180.';
    }

    if (dados.informacoesComerciaisMalformadas) {
        return 'Informe dados comerciais válidos.';
    }

    if (dados.loja_horarios.length > 500) {
        return 'O horário de funcionamento deve ter até 500 caracteres.';
    }

    if (dados.loja_pagamentos.length > 255) {
        return 'As formas de pagamento devem ter até 255 caracteres.';
    }

    const opcoesRecebimento = ['', '0', '1'];

    if (!opcoesRecebimento.includes(dados.loja_aceita_retirada)) {
        return 'Selecione uma opção válida para retirada.';
    }

    if (!opcoesRecebimento.includes(dados.loja_aceita_entrega)) {
        return 'Selecione uma opção válida para entrega.';
    }

    return null;
}


async function criarHash(senha) {
    const salt = randomBytes(16);
    const hash = await calcularHash(senha, salt, 64, CONFIG_SCRYPT);

    return salt.toString('hex') + ':' + hash.toString('hex');
}

async function conferirSenha(senha, hashSalvo) {
    const hashValido = /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hashSalvo || '');
    const [salt, hash] = (hashValido ? hashSalvo : HASH_DE_VERIFICACAO).split(':');
    const calculado = await calcularHash(senha, Buffer.from(salt, 'hex'), 64, CONFIG_SCRYPT);

    return timingSafeEqual(calculado, Buffer.from(hash, 'hex')) && hashValido;
}

function iniciarConta(req, res, conta) {
    iniciarSessao(req, res, conta);

    return res.redirect(conta.tipo === 'loja' ? '/produtos' : '/');
}

function tipoInicial(req) {
    return TIPOS_CONTA.has(req.query.tipo) ? req.query.tipo : 'pessoa';
}

exports.exibirPerfil = async (req, res) => {
    if (!req.conta) {
        return res.redirect('/conta/entrar');
    }

    const gerenciaLoja = req.conta.tipo === 'loja';
    const loja = gerenciaLoja ? await contaModel.buscarLoja(req.conta.id) : null;
    if (gerenciaLoja && !loja) return res.status(404).send('Loja não encontrada.');

    res.render('conta/perfil', { loja });
};

exports.exibirEdicaoLoja = async (req, res) => {
    const loja = await contaModel.buscarLoja(req.conta.id);
    if (!loja) return res.status(404).send('Loja não encontrada.');

    res.render('conta/editar', { dados: loja, erro: null });
};

exports.editarLoja = async (req, res) => {
    const dados = dadosLoja(req.body || {});
    const erro = validarLoja(dados);
    if (erro) return res.status(400).render('conta/editar', { dados, erro });

    const alteradas = await contaModel.atualizarLoja(req.conta.id, normalizarLoja(dados));
    if (alteradas === 0 && !await contaModel.buscarLoja(req.conta.id)) {
        return res.status(404).send('Loja não encontrada.');
    }

    res.redirect(303, '/conta');
};

exports.exibirCadastro = (req, res) => {
    if (req.conta) {
        return res.redirect('/conta');
    }

    res.render('conta/cadastro', { dados: dadosCadastro({ tipo: tipoInicial(req) }), erro: null });
};

exports.cadastrar = async (req, res) => {
    if (req.conta) {
        return res.redirect('/conta');
    }

    const body = req.body || {};
    const dados = dadosCadastro(body);
    const senha = typeof body.senha === 'string' ? body.senha : '';
    if (limitouTentativas(req, res, 'cadastro', 12)) {
        return res.status(429).render('conta/cadastro', {
            dados, erro: 'Muitas tentativas de cadastro. Aguarde alguns minutos.'
        });
    }

    const erro = validarCadastro(dados, senha);
    if (erro) {
        return res.status(400).render('conta/cadastro', { dados, erro });
    }

    const conta = {
        tipo: dados.tipo, nome: dados.nome, email: dados.email,
        ...normalizarLoja(dados.tipo === 'loja' ? dados : dadosLoja())
    };

    try {
        const criada = await contaModel.cadastrar(conta, await criarHash(senha));
        return iniciarConta(req, res, criada);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).render('conta/cadastro', { dados, erro: 'Já existe uma conta com esse e-mail.' });
        }
        throw err;
    }
};

exports.exibirEntrada = (req, res) => {
    if (req.conta) {
        return res.redirect('/conta');
    }

    res.render('conta/entrar', { dados: { tipo: tipoInicial(req), email: '' }, erro: null });
};

exports.entrar = async (req, res) => {
    if (req.conta) {
        return res.redirect('/conta');
    }

    const body = req.body || {};
    const dados = { tipo: texto(body.tipo), email: texto(body.email).toLowerCase() };
    const senha = typeof body.senha === 'string' ? body.senha : '';
    if (limitouTentativas(req, res, 'entrada', 20)) {
        return res.status(429).render('conta/entrar', {
            dados, erro: 'Muitas tentativas de acesso. Aguarde alguns minutos.'
        });
    }

    if (!TIPOS_CONTA.has(dados.tipo) || !emailValido(dados.email) || !senha || senha.length > 128) {
        return res.status(400).render('conta/entrar', { dados, erro: 'Confira o tipo de conta, o e-mail e a senha.' });
    }

    const encontrada = await contaModel.buscarPorEmail(dados.email);
    const senhaCorreta = await conferirSenha(senha, encontrada?.senha_hash);
    if (!senhaCorreta || encontrada.tipo !== dados.tipo) {
        return res.status(401).render('conta/entrar', { dados, erro: 'Tipo de conta, e-mail ou senha incorretos.' });
    }

    const { senha_hash, ...conta } = encontrada;
    return iniciarConta(req, res, conta);
};

exports.sair = (req, res) => {
    encerrarSessao(req, res);
    res.redirect('/');
};

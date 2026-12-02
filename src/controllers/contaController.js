const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const contaModel = require('../models/contaModel');
const { iniciarSessao, encerrarSessao } = require('../middlewares/contaSessao');

const calcularHash = promisify(scrypt);
const CONFIG_SCRYPT = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const HASH_DE_VERIFICACAO = '00'.repeat(16) + ':' + '00'.repeat(64);
const TIPOS_CONTA = new Set(['pessoa', 'loja']);
const CAMPOS_LOJA = ['loja_nome', 'loja_logo', 'loja_bairro', 'loja_endereco', 'loja_whatsapp'];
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

function dadosCadastro(body = {}) {
    return {
        tipo: texto(body.tipo),
        nome: texto(body.nome),
        email: texto(body.email).toLowerCase(),
        loja_nome: texto(body.loja_nome),
        loja_logo: texto(body.loja_logo),
        loja_bairro: texto(body.loja_bairro),
        loja_endereco: texto(body.loja_endereco),
        loja_whatsapp: texto(body.loja_whatsapp)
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
    if (dados.tipo === 'pessoa') {
        return null;
    }
    if (!dados.loja_nome || dados.loja_nome.length > 150) {
        return 'Informe um nome de loja de até 150 caracteres.';
    }
    if (dados.loja_logo && !normalizarLogo(dados.loja_logo)) {
        return 'Informe um link de imagem começando com http:// ou https://.';
    }
    if (dados.loja_bairro.length > 100 || dados.loja_endereco.length > 200) {
        return 'Confira o tamanho do bairro e do endereço informados.';
    }
    if (dados.loja_whatsapp && !normalizarWhatsapp(dados.loja_whatsapp)) {
        return 'Informe um WhatsApp brasileiro com DDD.';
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

exports.exibirPerfil = (req, res) => {
    if (!req.conta) {
        return res.redirect('/conta/entrar');
    }

    res.render('conta/perfil');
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

    const conta = { tipo: dados.tipo, nome: dados.nome, email: dados.email };
    for (const campo of CAMPOS_LOJA) {
        conta[campo] = dados.tipo === 'loja' ? (dados[campo] || null) : null;
    }
    conta.loja_logo = normalizarLogo(conta.loja_logo);
    conta.loja_whatsapp = normalizarWhatsapp(conta.loja_whatsapp);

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

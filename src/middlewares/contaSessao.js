const { randomBytes } = require('node:crypto');

const NOME_COOKIE = 'cestou_sessao';
const DURACAO_SESSAO = 12 * 60 * 60 * 1000;
const sessoes = new Map();

setInterval(() => {
    const agora = Date.now();
    for (const [token, sessao] of sessoes) {
        if (sessao.expira <= agora) {
            sessoes.delete(token);
        }
    }
}, 10 * 60 * 1000).unref();

function lerToken(req) {
    const cookie = (req.get('Cookie') || '').split(';')
        .map(valor => valor.trim())
        .find(valor => valor.startsWith(NOME_COOKIE + '='));
    const token = cookie?.slice(NOME_COOKIE.length + 1);

    return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function atributosCookie(req) {
    return { httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/' };
}

function iniciarSessao(req, res, conta) {
    sessoes.delete(lerToken(req));

    const token = randomBytes(32).toString('hex');
    sessoes.set(token, { conta, expira: Date.now() + DURACAO_SESSAO });
    res.cookie(NOME_COOKIE, token, { ...atributosCookie(req), maxAge: DURACAO_SESSAO });
}

function encerrarSessao(req, res) {
    sessoes.delete(lerToken(req));
    res.clearCookie(NOME_COOKIE, atributosCookie(req));
}

function carregarConta(req, res, next) {
    const token = lerToken(req);
    const sessao = sessoes.get(token);
    let conta = null;

    if (sessao && sessao.expira > Date.now()) {
        conta = sessao.conta;
        res.set('Cache-Control', 'private, no-store');
    } else if (token) {
        encerrarSessao(req, res);
    }

    req.conta = conta;
    res.locals.conta = conta;
    next();
}

function protegerPostLocal(req, res, next) {
    if (req.method !== 'POST') {
        return next();
    }

    const site = req.get('Sec-Fetch-Site');
    const origem = req.get('Origin');
    const origemLocal = req.protocol + '://' + req.get('Host');

    if (site === 'cross-site' || site === 'same-site' || (origem && origem !== origemLocal)) {
        return res.status(403).send('Envie o formulário pela página do Cestou.');
    }

    next();
}

module.exports = { carregarConta, iniciarSessao, encerrarSessao, protegerPostLocal };

const lista = require('../models/listaModel');

const avisos = {
    produto: 'O produto não está mais no catálogo.',
    quantidade: 'A quantidade deve estar entre 1 e 999.',
    limite: 'Sua lista pode ter até 100 produtos diferentes.',
    alterada: 'Sua lista, os preços ou o estoque mudaram. Confira a cesta e revise o pedido novamente.'
};

function idValido(id) {
    return typeof id === 'string' && /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2147483647;
}

exports.idValido = idValido;

exports.exibir = async (req, res) => {
    const [itens, lojas] = await Promise.all([
        lista.listar(req.conta.id),
        lista.comparar(req.conta.id)
    ]);
    for (const loja of lojas) {
        loja.faltam = itens.filter(item => loja.itens.get(item.id)?.quantidade !== item.quantidade);
    }
    lojas.sort((a, b) => a.faltam.length - b.faltam.length || a.centavos - b.centavos ||
        a.nome.localeCompare(b.nome, 'pt-BR'));
    const aviso = Object.hasOwn(avisos, req.query.aviso) ? avisos[req.query.aviso] : null;
    res.render('lista/index', { itens, lojas, aviso });
};

exports.adicionar = async (req, res) => {
    const id = req.body?.produto;
    if (!idValido(id)) return res.status(400).send('Produto inválido.');
    const erro = await lista.adicionar(req.conta.id, id);
    res.redirect(303, erro ? '/minha-lista?aviso=' + erro : '/minha-lista');
};

exports.atualizar = async (req, res) => {
    if (!idValido(req.params.id)) return res.status(400).send('Item inválido.');
    const quantidade = req.body?.quantidade;
    if (typeof quantidade !== 'string' || !/^[1-9]\d{0,2}$/.test(quantidade)) {
        return res.redirect(303, '/minha-lista?aviso=quantidade');
    }
    await lista.atualizar(req.conta.id, req.params.id, Number(quantidade));
    res.redirect(303, '/minha-lista');
};

exports.remover = async (req, res) => {
    if (!idValido(req.params.id)) return res.status(400).send('Item inválido.');
    await lista.remover(req.conta.id, req.params.id);
    res.redirect(303, '/minha-lista');
};

const test = require('node:test');
const assert = require('node:assert/strict');
const produtoModel = require('../src/models/produtoModel');

test('retorna os dados da comparacao', () => {
    const produto = produtoModel.obterComparacao();

    assert.ok(produto.nome);
    assert.ok(produto.embalagem);
    assert.ok(Array.isArray(produto.ofertas));
});

test('identifica corretamente o menor preco', () => {
    const produto = produtoModel.obterComparacao();

    const precos = produto.ofertas
        .filter(oferta => oferta.preco !== null)
        .map(oferta => oferta.preco);

    assert.equal(produto.menorPreco, Math.min(...precos));
});

test('ignora produtos indisponiveis no calculo do menor preco', () => {
    const produto = produtoModel.obterComparacao();

    assert.ok(produto.ofertas.some(oferta => oferta.preco === null));
    assert.ok(produto.menorPreco > 0);
});

test('disponibiliza todas as operacoes do CRUD', () => {
    const operacoes = [
        'listar',
        'buscarPorId',
        'cadastrar',
        'atualizar',
        'excluir'
    ];

    operacoes.forEach(operacao => {
        assert.equal(typeof produtoModel[operacao], 'function');
    });
});
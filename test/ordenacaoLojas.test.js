const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
    compararPorAvaliacao
} = require('../src/models/ordenacaoLojas');

test('ordena lojas pela maior nota', () => {
    const lojas = [
        { id: 1, loja_nome: 'Aurora', avaliacao_media: 3, avaliacao_total: 10 },
        { id: 2, loja_nome: 'Cajueiro', avaliacao_media: 5, avaliacao_total: 2 }
    ];

    assert.deepEqual(
        lojas.sort(compararPorAvaliacao).map(l => l.id),
        [2, 1]
    );
});

test('desempata pela quantidade de avaliacoes', () => {
    const lojas = [
        { id: 1, loja_nome: 'Aurora', avaliacao_media: 5, avaliacao_total: 2 },
        { id: 2, loja_nome: 'Cajueiro', avaliacao_media: 5, avaliacao_total: 10 }
    ];

    assert.deepEqual(
        lojas.sort(compararPorAvaliacao).map(l => l.id),
        [2, 1]
    );
});

test('coloca lojas sem avaliacoes no final', () => {
    const lojas = [
        { id: 1, loja_nome: 'Aurora', avaliacao_media: null, avaliacao_total: 0 },
        { id: 2, loja_nome: 'Cajueiro', avaliacao_media: 1, avaliacao_total: 1 }
    ];

    assert.deepEqual(
        lojas.sort(compararPorAvaliacao).map(l => l.id),
        [2, 1]
    );
});

test('desempata pela ordem alfabetica', () => {
    const lojas = [
        { id: 1, loja_nome: 'Zebra', avaliacao_media: 5, avaliacao_total: 3 },
        { id: 2, loja_nome: 'Aurora', avaliacao_media: 5, avaliacao_total: 3 }
    ];

    assert.deepEqual(
        lojas.sort(compararPorAvaliacao).map(l => l.id),
        [2, 1]
    );
});

test('interpreta corretamente notas decimais do MySQL', () => {
    const lojas = [
        { id: 1, loja_nome: 'Aurora', avaliacao_media: '4.2', avaliacao_total: '3' },
        { id: 2, loja_nome: 'Cajueiro', avaliacao_media: '4.8', avaliacao_total: '2' }
    ];

    assert.deepEqual(
        lojas.sort(compararPorAvaliacao).map(l => l.id),
        [2, 1]
    );
});

test('desempata pelo identificador da loja', () => {
    const lojas = [
        { id: 2, loja_nome: 'Aurora', avaliacao_media: 5, avaliacao_total: 3 },
        { id: 1, loja_nome: 'Aurora', avaliacao_media: 5, avaliacao_total: 3 }
    ];

    assert.deepEqual(
        lojas.sort(compararPorAvaliacao).map(l => l.id),
        [1, 2]
    );
});
const test = require('node:test');
const assert = require('node:assert/strict');
const produtoModel = require('../src/models/produtoModel');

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

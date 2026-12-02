const campos = ['nome', 'marca', 'embalagem'];

function normalizar(expressao, campo) {
    const texto = `TRIM(REGEXP_REPLACE(CONVERT(${expressao} USING utf8mb4), '[[:space:]]+', ' '))`;
    const valor = campo === 'embalagem'
        ? `REGEXP_REPLACE(${texto}, '(?<=[0-9]) (?=[[:alpha:]])', '')`
        : texto;

    return `${valor} COLLATE utf8mb4_unicode_ci`;
}

function coluna(alias, campo) {
    if (!campos.includes(campo) || typeof alias !== 'string' ||
        (alias !== '' && !/^[a-z_][a-z0-9_]*$/i.test(alias))) {
        throw new TypeError('Identificador de produto inválido.');
    }
    return alias ? alias + '.' + campo : campo;
}

function expressaoProduto(alias, campo) {
    return normalizar(coluna(alias, campo), campo);
}

function parametroProduto(campo) {
    if (!campos.includes(campo)) {
        throw new TypeError('Campo de produto inválido.');
    }
    return normalizar('?', campo);
}

function expressaoBuscaProduto(alias) {
    const colunas = campos.map(campo => coluna(alias, campo)).join(', ');
    return normalizar(`CONCAT_WS(' ', ${colunas})`, 'embalagem');
}

module.exports = { expressaoProduto, parametroProduto, expressaoBuscaProduto };

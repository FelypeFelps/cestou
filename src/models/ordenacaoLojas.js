function compararPorAvaliacao(a, b) {
    const notaA = a.avaliacao_media == null
        ? -1
        : Number(a.avaliacao_media);

    const notaB = b.avaliacao_media == null
        ? -1
        : Number(b.avaliacao_media);

    if (notaA !== notaB) {
        return notaB - notaA;
    }

    const totalA = Number(a.avaliacao_total || 0);
    const totalB = Number(b.avaliacao_total || 0);

    if (totalA !== totalB) {
        return totalB - totalA;
    }

    const porNome = a.loja_nome.localeCompare(
        b.loja_nome,
        'pt-BR'
    );

    if (porNome !== 0) {
        return porNome;
    }

    return Number(a.id) - Number(b.id);
}

module.exports = {
    compararPorAvaliacao
};
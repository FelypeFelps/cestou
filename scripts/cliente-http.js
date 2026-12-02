function criarClienteHttp(origem) {
    let sessao;
    return async function requisitar(caminho, dados) {
        const url = new URL(caminho, origem);
        if (url.origin !== origem) {
            throw new Error('A requisição precisa permanecer no servidor local do Cestou.');
        }
        const metodo = dados === undefined ? 'GET' : 'POST';
        const headers = new Headers();
        if (sessao) headers.set('Cookie', sessao);
        if (metodo === 'POST') headers.set('Origin', origem);

        const resposta = await fetch(url, {
            method: metodo,
            headers,
            body: dados === undefined ? undefined : new URLSearchParams(dados),
            redirect: 'manual',
            signal: AbortSignal.timeout(10000)
        });
        const cookie = resposta.headers.getSetCookie().find(valor => valor.startsWith('cestou_sessao='));
        if (cookie) [sessao] = cookie.split(';', 1);
        return { caminho: metodo + ' ' + url.pathname, status: resposta.status,
            destino: resposta.headers.get('location'), texto: await resposta.text() };
    };
}

module.exports = criarClienteHttp;

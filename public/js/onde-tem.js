(() => {
    const resultados = document.getElementById('resultadosLojas');
    const lista = document.getElementById('listaLojas');
    const painel = document.getElementById('painelMapaLojas');
    const mapa = document.getElementById('mapaLojas');
    const statusMapa = document.getElementById('statusMapa');
    const statusLocalizacao = document.getElementById('statusLocalizacao');
    const usarLocalizacao = document.getElementById('usarLocalizacao');
    const limparDistancias = document.getElementById('limparDistancias');

    const lojas = Array.from(lista.querySelectorAll('.loja-card'), card => {
        const { latitude, longitude } = card.dataset;
        const lat = Number(latitude);
        const lng = Number(longitude);
        const temCoordenadas = latitude !== '' && longitude !== '' &&
            Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

        return {
            card,
            coordenadas: temCoordenadas ? [lat, lng] : null,
            textoDistancia: card.querySelector('[data-distancia]')
        };
    });
    const lojasNoMapa = lojas.filter(loja => loja.coordenadas);
    if (lojasNoMapa.length === 0) return;

    const metros = new Intl.NumberFormat('pt-BR', { style: 'unit', unit: 'meter', maximumFractionDigits: 0 });
    const km = new Intl.NumberFormat('pt-BR', { style: 'unit', unit: 'kilometer', maximumFractionDigits: 1 });
    const ajudaLocalizacao = 'Calcule a distância em linha reta usando a localização apenas no seu navegador.';
    const paraRadianos = graus => graus * Math.PI / 180;

    function distanciaEmKm(latitude, longitude, [latLoja, lngLoja]) {
        const deltaLat = paraRadianos(latLoja - latitude);
        const deltaLng = paraRadianos(lngLoja - longitude);
        const haversine = Math.sin(deltaLat / 2) ** 2 +
            Math.cos(paraRadianos(latitude)) * Math.cos(paraRadianos(latLoja)) * Math.sin(deltaLng / 2) ** 2;
        return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)));
    }

    function mostrarDistancias({ coords: { latitude, longitude } }) {
        const ordenadas = lojas.map(loja => ({
            ...loja,
            distancia: loja.coordenadas ? distanciaEmKm(latitude, longitude, loja.coordenadas) : Infinity
        }));
        ordenadas.sort((a, b) => a.distancia - b.distancia);

        for (const { card, distancia, textoDistancia } of ordenadas) {
            textoDistancia.textContent = distancia === Infinity
                ? 'Distância indisponível'
                : distancia < 1 ? metros.format(distancia * 1000) : km.format(distancia);
            textoDistancia.hidden = false;
            lista.append(card);
        }

        usarLocalizacao.disabled = false;
        limparDistancias.hidden = false;
        statusLocalizacao.textContent = 'Lojas ordenadas pela distância aproximada em linha reta.';
    }

    function falhouLocalizacao(erro) {
        usarLocalizacao.disabled = false;
        statusLocalizacao.textContent = erro.code === 1
            ? 'Localização bloqueada. Você pode permitir no navegador ou usar o filtro por bairro.'
            : 'Não foi possível obter sua localização. Tente novamente ou use o filtro por bairro.';
    }

    function ativarDistancias() {
        if (!window.isSecureContext || !navigator.geolocation) {
            usarLocalizacao.hidden = true;
            statusLocalizacao.textContent = 'A localização não está disponível neste navegador ou endereço. Use o filtro por bairro.';
            return;
        }

        statusLocalizacao.textContent = ajudaLocalizacao;
        usarLocalizacao.addEventListener('click', () => {
            usarLocalizacao.disabled = true;
            statusLocalizacao.textContent = 'Aguardando a localização do dispositivo…';
            navigator.geolocation.getCurrentPosition(mostrarDistancias, falhouLocalizacao, {
                maximumAge: 60000,
                timeout: 10000
            });
        });

        limparDistancias.addEventListener('click', () => {
            for (const { card, textoDistancia } of lojas) {
                textoDistancia.hidden = true;
                textoDistancia.textContent = '';
                lista.append(card);
            }
            usarLocalizacao.focus();
            limparDistancias.hidden = true;
            statusLocalizacao.textContent = ajudaLocalizacao;
        });
    }

    function carregarRecurso(elemento, integridade) {
        return new Promise((resolve, reject) => {
            elemento.integrity = integridade;
            elemento.crossOrigin = 'anonymous';
            elemento.addEventListener('load', resolve, { once: true });
            elemento.addEventListener('error', reject, { once: true });
            document.head.append(elemento);
        });
    }

    async function carregarMapa() {
        try {
            const baseLeaflet = 'https://unpkg.com/leaflet@1.9.4/dist/';
            const estilo = document.createElement('link');
            estilo.rel = 'stylesheet';
            estilo.href = baseLeaflet + 'leaflet.css';
            const script = document.createElement('script');
            script.src = baseLeaflet + 'leaflet.js';
            await Promise.all([
                carregarRecurso(estilo, 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='),
                carregarRecurso(script, 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=')
            ]);

            const leaflet = window.L;
            mapa.hidden = false;
            const visualizacao = leaflet.map(mapa, { scrollWheelZoom: false });
            const pontos = lojasNoMapa.map(loja => loja.coordenadas);
            visualizacao.fitBounds(pontos, { maxZoom: 15, padding: [28, 28] });

            const tiles = leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            });
            let faltamRuas = false;
            tiles.on('loading', () => { faltamRuas = false; });
            tiles.on('tileerror', () => { faltamRuas = true; });
            tiles.on('load', () => {
                statusMapa.textContent = faltamRuas
                    ? 'O mapa de ruas não carregou por completo. A lista de lojas continua disponível.'
                    : '';
            });
            tiles.addTo(visualizacao);

            const marcador = leaflet.divIcon({ className: 'loja-marcador', iconSize: [18, 18] });
            for (const { card, coordenadas } of lojasNoMapa) {
                const nome = card.querySelector('h3').textContent;
                const popup = document.createElement('div');
                const titulo = document.createElement('strong');
                titulo.textContent = nome;
                const link = document.createElement('a');
                link.className = 'd-block';
                link.href = card.querySelector('a').href;
                link.textContent = 'Ver loja';
                popup.append(titulo, link);
                leaflet.marker(coordenadas, { icon: marcador, title: nome, alt: nome })
                    .addTo(visualizacao).bindPopup(popup);
            }
        } catch {
            mapa.hidden = true;
            statusMapa.textContent = 'Não foi possível carregar o mapa. Consulte as lojas na lista.';
        }
    }

    document.getElementById('controlesLocalizacao').hidden = false;
    painel.hidden = false;
    resultados.classList.add('com-mapa');
    ativarDistancias();
    carregarMapa();
})();

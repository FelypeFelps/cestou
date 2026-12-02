
const produtoModel = require('../models/produtoModel');

exports.exibir = (req, res) => {
    const comparacao = produtoModel.obterComparacao();

    const loja = {
        nome: 'Mercadinho São José',
        sigla: 'SJ',
        avaliacao: '4,9',
        totalAvaliacoes: 212,
        distancia: '650 m',
        endereco: 'Rua das Flores, 120 · Centro',
        horario: 'Seg. a sáb., 8h às 19h',
        pagamento: 'Pix, cartão e dinheiro',
        recebimento: 'Retirada na loja e entrega',
        produtos: [
            {
                nome: 'Arroz branco Tipo 1',
                marca: 'Tio João',
                embalagem: '5 kg',
                preco: 24.90,
                atualizado: 'Hoje às 09:45'
            },
            {
                nome: 'Feijão carioca',
                marca: 'Kicaldo',
                embalagem: '1 kg',
                preco: 8.49,
                atualizado: 'Hoje às 09:45'
            }
        ],
        avaliacaoCliente: {
            nome: 'Ana M.',
            nota: '5 de 5',
            comentario: 'Separei a compra e retirei no fim da tarde. Foi rápido.'
        }
    };

    res.render('detalhes-loja/index', {
        comparacao,
        loja
    });
};

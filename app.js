require('dotenv').config();

const path = require('path');
const express = require('express');
const homeRoutes = require('./src/routes/homeRoutes');
const produtoRoutes = require('./src/routes/produtoRoutes');
const comparacaoRoutes = require('./src/routes/comparacaoRoutes');
const ondeTemRoutes = require('./src/routes/ondeTemRoutes');
const detalhesLojaRoutes = require('./src/routes/detalhesLojaRoutes');
const contaRoutes = require('./src/routes/contaRoutes');
const listaRoutes = require('./src/routes/listaRoutes');
const pedidoRoutes = require('./src/routes/pedidoRoutes');
const avaliacaoRoutes = require('./src/routes/avaliacaoRoutes');
const { carregarConta, protegerPostLocal } = require('./src/middlewares/contaSessao');


const app = express();
const PORT = process.env.PORT || 3000;
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
app.locals.formatarMoeda = valor => moeda.format(valor);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src', 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(protegerPostLocal);
app.use(carregarConta);

app.use('/', homeRoutes);
app.use('/conta', contaRoutes);
app.use('/produtos', produtoRoutes);
app.use('/comparacao', comparacaoRoutes);
app.use('/onde-tem', ondeTemRoutes);
app.use('/detalhes-loja', detalhesLojaRoutes);
app.use('/minha-lista', listaRoutes);
app.use('/pedidos', pedidoRoutes);
app.use('/avaliacoes', avaliacaoRoutes);

app.listen(PORT, () => {
  console.log(`Cestou rodando em http://localhost:${PORT}`);
});

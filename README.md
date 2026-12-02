# Cestou

Projeto acadêmico de Programação Web II. O Cestou propõe facilitar a comparação de preços e a localização de produtos nos mercadinhos da cidade, valorizando o comércio local.

Esta versão integra o MySQL para contas de pessoa e loja, gerenciamento de produtos e comparação de preços publicados pelos estabelecimentos.

## Problema e proposta

Quem compra em mercadinhos e pequenos comércios do bairro não tem uma forma fácil de saber onde um produto está mais barato: é preciso ir de loja em loja ou perguntar. Ao mesmo tempo, muitos desses comerciantes não têm presença na internet e acabam perdendo clientes para as grandes redes.

A proposta do Cestou é reunir produtos e preços dos comércios locais em um só lugar. O consumidor pode pesquisar e comparar as ofertas publicadas, e cada lojista gerencia seus próprios produtos.

## Integrantes e responsabilidades

| Integrante | Contribuições na P1 | Contribuições na P2 |
|---|---|---|
| Felipe da Costa Mota | Menu de navegação, organização dos diretórios e documentação inicial. | Integração do CRUD ao menu, atualização da documentação e capturas de tela. |
| Luan Lucas Oliveira Sousa | Protótipos da área do cliente, página inicial, Controller inicial, CSS da Home e documentação. | Listagem de produtos, ações de edição e exclusão, pesquisa e contador de registros. |
| Luís Felype Monteiro da Silva Sousa | Inicialização do projeto, estrutura MVC, dependências, Model e integração do layout. | Banco de dados, conexão MySQL, Model de produtos, ordenação alfabética, testes automatizados, correção da navegação e revisão final da documentação. |
| Renan Cardoso da Rocha | Componentes reutilizáveis de cabeçalho e rodapé. | Formulários de cadastro e edição, validação dos formulários e telas de comparação de preços, localização de produtos e detalhes da loja. |
| Vitor Sâmile Silva Santos | Configuração do servidor Express e da rota inicial. | Controller de produtos, validação dos dados e identificadores, rotas do CRUD e integração ao servidor. |

## Tecnologias

| Item | Escolha |
|---|---|
| Linguagem e ambiente | JavaScript com Node.js e módulos CommonJS |
| Framework web | Express 5 |
| Templates | EJS |
| Interface | HTML, CSS e Bootstrap 5 |
| Banco de dados | MySQL 8 |
| Conexão com o banco | mysql2/promise |
| Variáveis de ambiente | dotenv |
| Desenvolvimento | nodemon |
| Testes automatizados | node:test e node:assert/strict |
| Versionamento | Git e GitHub |

## Funcionalidades implementadas

### Contas de pessoa e loja

- Cadastro e login com escolha do tipo de conta.
- Perfil editável da loja com nome, logo por URL, bairro, endereço, WhatsApp e coordenadas opcionais.
- Sessões locais com duração de até 12 horas. Reiniciar o servidor encerra as sessões, e as contas ficam salvas no MySQL.

### Gerenciamento de produtos

- Cadastro de produtos com nome, marca, embalagem, preço, estoque, categoria opcional e descrição opcional.
- Disponibilidade na tabela de produtos e data da última alteração do preço nas ofertas.
- Edição e exclusão disponíveis para a loja proprietária de cada produto.
- Listagem dos produtos cadastrados.
- Edição dos dados de um produto.
- Exclusão com confirmação.
- Ordenação alfabética por nome e marca, utilizando o ID como critério de desempate.
- Pesquisa por nome, marca ou embalagem.
- Contador de produtos cadastrados e encontrados na pesquisa.
- Mensagem quando não existem produtos cadastrados ou encontrados.

### Validação dos dados

- Verificação dos campos obrigatórios no formulário e no servidor.
- Limitação da quantidade de caracteres de cada campo.
- Rejeição de valores preenchidos somente com espaços.
- Preservação dos valores digitados em caso de erro de validação.
- Validação dos identificadores recebidos pelas rotas de edição e exclusão.
- Tratamento de produtos inexistentes nas consultas e operações do CRUD.

### Área do cliente

- Página inicial com busca por nome, marca ou embalagem, filtro por categoria, sugestões do catálogo e preços publicados em destaque.
- Comparação por nome, marca e embalagem, com tratamento de variações de formatação como `500 g` e `500g`. Ofertas com estoque zero ficam visíveis. O destaque de menor preço considera ofertas com estoque positivo ou ainda não informado.
- Tela Onde tem?, com busca por produto ou loja, filtro por bairro e mapa das lojas que cadastraram coordenadas. A pessoa pode autorizar o navegador a calcular a distância em linha reta e ordenar os resultados.
- Detalhes da loja com as ofertas publicadas e atalhos de mapa e WhatsApp quando há endereço ou número cadastrado.
- Cabeçalho, menu e rodapé compartilhados.
- Layout responsivo utilizando Bootstrap e CSS.

A página inicial e as telas de busca, comparação e detalhes exibem os dados do MySQL. Produtos sem categoria continuam na busca geral.

## Lista de compras e pedidos

- Entre com uma conta de pessoa e use **Comparar preços → Adicionar à lista**. Em **Minha lista**, ajuste as quantidades, remova itens e compare o valor da cesta por loja.
- Nos resultados de **Total por loja**, cestas completas aparecem primeiro, da mais barata à mais cara. Consulte também os subtotais e os itens que faltam nas lojas com ofertas parciais.
- Selecione **Revisar pedido** em uma loja com cesta completa, escolha retirada ou entrega e confirme. Na entrega, informe o endereço. O total exibido corresponde aos produtos.
- Acompanhe o pedido em **Meus pedidos**. Com uma conta de loja, abra **Pedidos da loja** para atualizar o status dos pedidos recebidos.
- A confirmação reserva as unidades no estoque conhecido. Um cancelamento devolve as unidades reservadas. Produtos anteriores à migração começam com estoque não informado até a loja preencher a quantidade.

## Avaliações e informações das lojas

- Clientes podem avaliar compras concluídas com notas de 1 a 5 estrelas e comentários opcionais de até 500 caracteres.
- Cada pedido concluído permite apenas uma avaliação, realizada pelo cliente responsável pela compra.
- As avaliações são armazenadas no MySQL e vinculadas aos pedidos.
- A página de detalhes da loja apresenta a média das notas, a quantidade de avaliações e os comentários das compras verificadas.
- As páginas Comparar preços e Onde tem? permitem ordenar as lojas pela maior avaliação.
- Em caso de empate, são consideradas a quantidade de avaliações, a ordem alfabética e o identificador da loja.
- Lojas sem avaliações aparecem no final da ordenação por nota.
- Lojistas podem cadastrar horários de funcionamento, formas de pagamento e disponibilidade de retirada e entrega.
- Informações comerciais não preenchidas são exibidas como Não informado.
- As opções de recebimento são informações comerciais exibidas ao cliente.


## Banco de dados

O banco `cestou_p2` usa as tabelas `contas` e `produtos`. A tabela `contas` guarda o tipo da conta, o e-mail único, a senha em hash e os dados públicos da loja. A tabela `produtos` contém os campos a seguir.

| Campo | Tipo | Restrição |
|---|---|---|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| nome | VARCHAR(150) | NOT NULL |
| marca | VARCHAR(100) | NOT NULL |
| embalagem | VARCHAR(50) | NOT NULL |
| categoria | VARCHAR(20) | Opcional, usada para filtrar o catálogo |
| loja_id | INT | Referência a `contas.id` |
| preco | DECIMAL(10,2) | Preço em reais |
| descricao | VARCHAR(255) | Opcional |
| estoque | INT UNSIGNED | Quantidade disponível, com `NULL` para produtos sem informação |
| preco_atualizado_em | DATETIME(3) | Data da última alteração do preço, quando registrada |

O script de criação do banco está disponível em [database/schema.sql](database/schema.sql).

A migração [002-lista-pedidos.sql](database/002-lista-pedidos.sql) cria `lista_itens`, `pedidos` e `pedido_itens`. A migração [003-estoque-localizacao.sql](database/003-estoque-localizacao.sql) acrescenta estoque, data de atualização de preço, coordenadas e vínculo das reservas aos itens do pedido.

Ao reaplicar o script em uma instalação anterior, os produtos existentes continuam na listagem pública. A comparação apresenta as ofertas com preço publicadas pelas lojas.

A conexão com o MySQL é centralizada no arquivo `src/models/conexao.js`, utilizando um pool de conexões e variáveis de ambiente.

As consultas do CRUD utilizam parâmetros para receber os valores informados pelo usuário.

## Organização MVC

O projeto segue a arquitetura MVC, com as rotas Express direcionando as requisições aos Controllers.

- **Model:** responsável pelo acesso ao banco de dados e pelas operações relacionadas aos dados.
- **View:** responsável pela apresentação das informações utilizando EJS, HTML, CSS e Bootstrap.
- **Controller:** recebe as requisições, valida os dados, consulta o Model e seleciona a resposta.
- **Routes:** associa os endereços e métodos HTTP às funções dos Controllers.

O arquivo `produtoModel.js` contém as seguintes funções:

| Função | Finalidade |
|---|---|
| listar(lojaId) | Retorna os produtos em ordem alfabética, com filtro opcional por loja. |
| buscarPorId(id, lojaId) | Consulta um produto da loja pelo identificador. |
| cadastrar(produto, lojaId) | Insere um produto vinculado à loja. |
| atualizar(id, produto, lojaId) | Atualiza um produto da loja. |
| excluir(id, lojaId) | Remove um produto da loja. |

O componente `header.ejs` abre o documento HTML, carrega os estilos compartilhados e inclui o menu de navegação. O componente `footer.ejs` apresenta o rodapé, carrega o JavaScript do Bootstrap e encerra o documento HTML.

### Fluxo do CRUD

```text
Requisição HTTP
  ↓
produtoRoutes.js
  ↓
produtoController.js
  ↓
produtoModel.js
  ↓
conexao.js
  ↓
MySQL
```

O Controller recebe o resultado do Model e renderiza uma View ou redireciona o usuário para a listagem.

### Rotas implementadas

| Método | Rota | Finalidade |
|---|---|---|
| GET | / | Página inicial |
| GET | /comparacao | Pesquisa, filtro por categoria e comparação de ofertas publicadas |
| GET | /onde-tem | Busca de lojas e filtro por bairro |
| GET | /detalhes-loja/:id | Perfil público e ofertas de uma loja |
| GET | /conta | Perfil da conta atual |
| GET, POST | /conta/cadastro | Cadastro de pessoa ou loja |
| GET, POST | /conta/entrar | Login |
| POST | /conta/sair | Logout |
| GET | /produtos | Listar produtos |
| GET | /produtos/cadastrar | Exibir formulário de cadastro |
| POST | /produtos/cadastrar | Cadastrar produto |
| GET | /produtos/editar/:id | Exibir formulário de edição |
| POST | /produtos/editar/:id | Atualizar produto |
| POST | /produtos/excluir/:id | Excluir produto |

## Estrutura do projeto

```text
cestou/
├── app.js
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
├── README.md
├── database/
│   ├── schema.sql
│   ├── 002-lista-pedidos.sql
│   ├── 003-estoque-localizacao.sql
│   ├── 004-avaliacoes-lojas.sql
│   └── 005-categorias-produtos.sql
├── docs/
│   ├── prints/
│   │   ├── 01_produtos_cadastrados.png
│   │   ├── 02_produto_edicao.png
│   │   ├── 03_exclusao_produto.png
│   │   └── 04_cadastro.png
│   └── prototipos/
│       └── cliente.pdf
├── public/
│   ├── css/
│   │   ├── comparacao.css
│   │   ├── detalhes-loja.css
│   │   ├── home.css
│   │   ├── onde-tem.css
│   │   └── style.css
│   ├── images/
│   └── js/
├── src/
│   ├── controllers/
│   │   ├── contaController.js
│   │   ├── comparacaoController.js
│   │   ├── detalhesLojaController.js
│   │   ├── homeController.js
│   │   ├── ondeTemController.js
│   │   └── produtoController.js
│   ├── middlewares/
│   │   └── contaSessao.js
│   ├── models/
│   │   ├── conexao.js
│   │   ├── contaModel.js
│   │   ├── lojaModel.js
│   │   └── produtoModel.js
│   ├── routes/
│   │   ├── contaRoutes.js
│   │   ├── comparacaoRoutes.js
│   │   ├── detalhesLojaRoutes.js
│   │   ├── homeRoutes.js
│   │   ├── ondeTemRoutes.js
│   │   └── produtoRoutes.js
│   └── views/
│       ├── cliente/
│       │   └── index.ejs
│       ├── comparacao/
│       │   └── index.ejs
│       ├── components/
│       │   ├── header.ejs
│       │   ├── menu.ejs
│       │   ├── footer.ejs
│       │   └── logoLoja.ejs
│       ├── conta/
│       │   ├── cadastro.ejs
│       │   ├── entrar.ejs
│       │   └── perfil.ejs
│       ├── detalhes-loja/
│       │   └── index.ejs
│       ├── onde-tem/
│       │   └── index.ejs
│       └── produtos/
│           ├── index.ejs
│           ├── cadastro.ejs
│           ├── campos.ejs
│           └── editar.ejs
└── test/
    └── produtoModel.test.js
```

## Como instalar e executar

### Pré-requisitos

- Node.js 22 ou superior.
- npm.
- MySQL Server 8.
- Git.
- MySQL Workbench (opcional).
- Conexão com a internet para instalação das dependências e carregamento do Bootstrap.

### 1. Clonar o repositório

```bash
git clone https://github.com/FelypeFelps/cestou.git
cd cestou
npm ci
```

### 2. Criar o banco de dados

No MySQL Workbench, execute os seguintes arquivos, nesta ordem:

1. `database/schema.sql`
2. `database/002-lista-pedidos.sql`
3. `database/003-estoque-localizacao.sql`
4. `database/004-avaliacoes-lojas.sql`
5. `database/005-categorias-produtos.sql`

Use a mesma sequência para atualizar instalações existentes.

Os scripts criam ou atualizam o banco `cestou_p2`.

A migração `004-avaliacoes-lojas.sql` cria a tabela de avaliações e acrescenta os campos de horário de funcionamento, formas de pagamento, retirada e entrega à tabela de contas.

A migração `005-categorias-produtos.sql` adiciona a categoria opcional dos produtos. Cada lojista pode preencher a categoria de ofertas existentes na edição do produto.

Para conferir:

```sql
USE cestou_p2;
SHOW TABLES;
DESCRIBE produtos;
DESCRIBE contas;
DESCRIBE avaliacoes;
```

Também é possível executar os scripts pelo cliente MySQL no terminal:

```bash
mysql -u root -p
```

Dentro do MySQL, utilize o comando SOURCE com o caminho correspondente aos arquivos no computador:

```sql
SOURCE C:/Projetos/Cestou/database/schema.sql;
SOURCE C:/Projetos/Cestou/database/002-lista-pedidos.sql;
SOURCE C:/Projetos/Cestou/database/003-estoque-localizacao.sql;
SOURCE C:/Projetos/Cestou/database/004-avaliacoes-lojas.sql;
SOURCE C:/Projetos/Cestou/database/005-categorias-produtos.sql;
```



### 3. Configurar as variáveis de ambiente

Crie o arquivo `.env` na raiz do projeto a partir do `.env.example`.

No PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure os dados da conexão:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=cestou_p2
```

Preencha `DB_PASSWORD` com a senha do MySQL local e ajuste os demais valores caso necessário.

O arquivo `.env` contém informações de acesso ao banco e não deve ser publicado no GitHub.

### 4. Iniciar a aplicação

```bash
npm start
```

Acesse:

- Página inicial: http://localhost:3000
- Produtos: http://localhost:3000/produtos
- Comparação: http://localhost:3000/comparacao
- Onde tem?: http://localhost:3000/onde-tem
- Cadastro de conta: http://localhost:3000/conta/cadastro
- Login: http://localhost:3000/conta/entrar
- Detalhes da loja: use **Ver loja** nos resultados de busca ou comparação

Para encerrar o servidor, pressione `Ctrl+C`.

### Modo de desenvolvimento

Para reiniciar automaticamente o servidor após alterações:

```bash
npm run dev
```

Utilize apenas um dos comandos de execução por vez.

### Alteração da porta

Por padrão, o servidor utiliza a porta 3000. Para utilizar outra porta, adicione ao `.env`:

```dotenv
PORT=3001
```

## Demonstração

Com o servidor e o banco locais já configurados, execute no PowerShell 7.

```powershell
$env:CESTOU_DEMO_SENHA = Read-Host -MaskInput 'Senha para as contas de demonstração'
npm run demo:seed
```

O comando cria três lojas de exemplo e quatro ofertas por loja. Para repetir, use a mesma senha de demonstração. A URL padrão é http://127.0.0.1:3000 e pode ser ajustada em `CESTOU_DEMO_URL`.

## Testes

### Testes automatizados

Os testes unitários estão no diretório `test/` e utilizam módulos nativos do Node.js.

Execute:

```bash
npm test
```

Os testes verificam:

- A existência das funções responsáveis pelas operações do CRUD.
- A ordenação das lojas por avaliação, incluindo empates e lojas sem notas.

Para testar os fluxos reais com MySQL, configure uma instância de testes e execute no PowerShell 7.

```powershell
$env:CESTOU_INTEGRATION = '1'
$env:CESTOU_TEST_DB_HOST = '127.0.0.1'
$env:CESTOU_TEST_DB_PORT = '3306'
$env:CESTOU_TEST_DB_USER = 'usuario_de_testes'
$env:CESTOU_TEST_DB_PASSWORD = Read-Host -MaskInput 'Senha do MySQL de testes'
npm run test:integracao
```

A conta do MySQL de testes precisa criar e remover o banco temporário `cestou_teste_*`. A suíte usa esse banco para testar a página inicial, contas, estoque, comparação, pedidos e avaliações.

### Testes manuais

Para verificar o funcionamento integrado:

1. Crie uma conta de loja, entre nela e abra **Meus produtos**.
2. Cadastre produtos com nome, marca, embalagem e preço.
3. Confira a ordenação alfabética.
4. Pesquise produtos pelo nome, marca ou embalagem.
5. Verifique o contador de registros.
6. Edite um produto e confira a alteração.
7. Tente cadastrar produtos com campos vazios ou apenas espaços.
8. Teste uma URL de edição com identificador inválido.
9. Cancele uma exclusão e depois confirme a exclusão de um produto de teste.
10. Crie uma segunda conta de loja e publique o mesmo produto com outro preço. Em **Comparar preços**, confira se o menor valor fica destacado.
11. Entre como pessoa, pesquise uma oferta e abra os detalhes da loja. Confira também o filtro por bairro.
12. Reinicie o servidor e confira a persistência das contas e dos produtos.

Para consultar os registros diretamente no MySQL:

```sql
SELECT * FROM cestou_p2.produtos;
```

## Capturas de tela do CRUD na P2

### Listagem de produtos

![Listagem de produtos](docs/prints/01_produtos_cadastrados.png)

### Cadastro de produtos

![Cadastro de produtos](docs/prints/04_cadastro.png)

### Edição de produtos

![Edição de produtos](docs/prints/02_produto_edicao.png)

### Exclusão de produtos

![Exclusão de produtos](docs/prints/03_exclusao_produto.png)

## Protótipos

- [Protótipos da área do cliente (PDF)](docs/prototipos/cliente.pdf)

## Repositório

- [Código-fonte](https://github.com/FelypeFelps/cestou)
- [Histórico de commits](https://github.com/FelypeFelps/cestou/commits/main/)

Projeto acadêmico desenvolvido por estudantes de Análise e Desenvolvimento de Sistemas do IFMA – Campus Grajaú.

# Cestou

Projeto acadêmico de Programação Web II. O Cestou propõe facilitar a comparação de preços e a localização de produtos nos mercadinhos da cidade, valorizando o comércio local.

Esta versão corresponde à **segunda etapa (P2)**, que acrescenta à estrutura da P1 a integração com MySQL, o CRUD de produtos, validações, pesquisa, testes automatizados e novas telas da área do cliente.

## Problema e proposta

Quem compra em mercadinhos e pequenos comércios do bairro não tem uma forma fácil de saber onde um produto está mais barato: é preciso ir de loja em loja ou perguntar. Ao mesmo tempo, muitos desses comerciantes não têm presença na internet e acabam perdendo clientes para as grandes redes.

A proposta do Cestou é reunir produtos, preços e disponibilidade dos comércios locais em um só lugar. Nas próximas etapas, o consumidor poderá pesquisar e comparar produtos, enquanto o lojista poderá cadastrar e atualizar as informações da sua loja.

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

### Gerenciamento de produtos

- Cadastro de produtos no MySQL.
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

- Página inicial com exemplo de comparação de preços.
- Tela de comparação de preços.
- Tela Onde tem?, apresentando estabelecimentos com produtos disponíveis.
- Tela de detalhes da loja, apresentando informações do estabelecimento e exemplos de produtos.
- Cabeçalho, menu e rodapé compartilhados.
- Layout responsivo utilizando Bootstrap e CSS.

As telas da área do cliente utilizam dados ilustrativos. O CRUD de produtos utiliza registros reais armazenados no MySQL.

## Funcionalidades previstas

O sistema completo ainda não está implementado. Entre as funcionalidades previstas estão:

- Cadastro e gerenciamento de estabelecimentos.
- Relacionamento entre produtos e estabelecimentos.
- Gerenciamento de preços e disponibilidade.
- Comparação de preços utilizando dados reais.
- Pesquisa de produtos na área do cliente.
- Autenticação de usuários.
- Lista de compras e pedidos.
- Painel administrativo do lojista.
- Integração com mapas e localização.

Alguns links, filtros e botões das telas ilustrativas ainda não possuem ações implementadas.

## Banco de dados

Nesta etapa, utilizamos o banco `cestou_p2` e a tabela provisória `produtos`.

| Campo | Tipo | Restrição |
|---|---|---|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| nome | VARCHAR(150) | NOT NULL |
| marca | VARCHAR(100) | NOT NULL |
| embalagem | VARCHAR(50) | NOT NULL |

O script de criação do banco está disponível em [database/schema.sql](database/schema.sql).

Os campos de preço e estoque não fazem parte desta tabela provisória, pois futuramente dependerão do estabelecimento que comercializa o produto.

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
| listar() | Retorna os produtos em ordem alfabética. |
| buscarPorId(id) | Consulta um produto pelo identificador. |
| cadastrar(produto) | Insere um produto no banco. |
| atualizar(id, produto) | Atualiza os dados de um produto. |
| excluir(id) | Remove um produto do banco. |
| obterComparacao() | Retorna dados ilustrativos de comparação de preços. |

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
| GET | /comparacao | Comparação ilustrativa de preços |
| GET | /onde-tem | Disponibilidade ilustrativa de produtos |
| GET | /detalhes-loja | Detalhes ilustrativos da loja |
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
│   └── schema.sql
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
│   │   ├── comparacaoController.js
│   │   ├── detalhesLojaController.js
│   │   ├── homeController.js
│   │   ├── ondeTemController.js
│   │   └── produtoController.js
│   ├── models/
│   │   ├── conexao.js
│   │   └── produtoModel.js
│   ├── routes/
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
│       │   └── footer.ejs
│       ├── detalhes-loja/
│       │   └── index.ejs
│       ├── onde-tem/
│       │   └── index.ejs
│       └── produtos/
│           ├── index.ejs
│           ├── cadastro.ejs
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

Abra o arquivo `database/schema.sql` no MySQL Workbench e execute todo o script.

O script criará o banco `cestou_p2` e a tabela `produtos`.

Para conferir:

```sql
USE cestou_p2;
SHOW TABLES;
DESCRIBE produtos;
```

Também é possível executar o script pelo cliente MySQL no terminal:

```bash
mysql -u root -p
```

Dentro do MySQL, utilize o comando SOURCE com o caminho correspondente ao arquivo no computador:

```sql
SOURCE C:/Projetos/Cestou/database/schema.sql;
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
- Detalhes da loja: http://localhost:3000/detalhes-loja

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

## Testes

### Testes automatizados

Os testes automatizados estão no arquivo `test/produtoModel.test.js` e utilizam módulos nativos do Node.js.

Execute:

```bash
npm test
```

Os testes verificam:

- A estrutura dos dados da comparação de preços.
- A identificação correta do menor preço.
- O tratamento de produtos indisponíveis na comparação ilustrativa.
- A existência das funções responsáveis pelas operações do CRUD.

Na execução realizada em 02/12/2026, os quatro testes foram aprovados.

Esses testes não executam consultas SQL nem substituem os testes de integração com o MySQL.

### Testes manuais

Para verificar o funcionamento integrado:

1. Acesse a listagem de produtos.
2. Cadastre produtos com nome, marca e embalagem.
3. Confira a ordenação alfabética.
4. Pesquise produtos pelo nome, marca ou embalagem.
5. Verifique o contador de registros.
6. Edite um produto e confira a alteração.
7. Tente cadastrar produtos com campos vazios ou apenas espaços.
8. Teste uma URL de edição com identificador inválido.
9. Cancele uma exclusão e depois confirme a exclusão de um produto de teste.
10. Reinicie o servidor e confira a persistência dos registros.
11. Verifique a navegação entre as páginas implementadas.

Para consultar os registros diretamente no MySQL:

```sql
SELECT * FROM cestou_p2.produtos;
```

## Capturas de tela do CRUD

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

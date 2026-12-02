# Cestou

Projeto acadêmico de Programação Web II. O Cestou propõe facilitar a comparação de preços e a localização de produtos nos mercadinhos da cidade, valorizando o comércio local.

Esta versão corresponde à **segunda etapa**, que acrescenta à estrutura da 1 a conexão com MySQL e o CRUD de produtos, com validação de campos obrigatórios. O sistema completo ainda não está implementado.

## Problema e proposta

Quem compra em mercadinhos e pequenos comércios do bairro não tem uma forma fácil de saber onde um produto está mais barato: é preciso ir de loja em loja ou perguntar. Ao mesmo tempo, muitos desses comerciantes não têm presença na internet e acabam perdendo clientes para as grandes redes.

A proposta do Cestou é reunir produtos, preços e disponibilidade dos comércios locais em um só lugar. Nas próximas etapas, o consumidor poderá pesquisar e comparar produtos, enquanto o lojista poderá cadastrar e atualizar as informações da sua loja.

## Integrantes e responsabilidades

| Integrante | Contribuições na P1 | Contribuições na P2 |
|---|---|---|
| Felipe da Costa Mota | Menu de navegação, organização complementar dos diretórios e documentação inicial. | Integração do gerenciamento de produtos ao menu e atualização da documentação. |
| Luís Felype Monteiro da Silva Sousa | Inicialização do projeto, estrutura MVC, dependências, Model e integração do layout. | Criação do banco e da tabela, configuração da conexão com MySQL, implementação e testes do Model de produtos. |
| Luan Lucas Oliveira Sousa | Protótipos da área do cliente, página inicial, Controller inicial, CSS da Home e documentação. | Tela de listagem de produtos e ações de edição e exclusão. |
| Renan Cardoso da Rocha | Componentes reutilizáveis de cabeçalho e rodapé. | Formulários de cadastro e edição de produtos. |
| Vitor Sâmile Silva Santos | Configuração do servidor Express e da rota inicial. | Controller de produtos, validação dos dados, rotas do CRUD e integração ao servidor. |

## Tecnologias

| Item | Escolha |
|---|---|
| Linguagem e ambiente | JavaScript com Node.js, utilizando módulos CommonJS |
| Framework web | Express 5 |
| Templates | EJS |
| Interface | HTML, CSS e Bootstrap 5, carregado por CDN |
| Banco de dados | MySQL 8, utilizando `mysql2/promise` |
| Variáveis de ambiente | `dotenv` |
| Desenvolvimento | `nodemon` para reiniciar o servidor após alterações |
| Versionamento | Git e GitHub |

## O que funciona nesta versão

- Página inicial em `GET /`, com o comparador ilustrativo da P1.
- Cabeçalho, menu e rodapé compartilhados entre as telas.
- Listagem de produtos cadastrados no MySQL.
- Cadastro, edição e exclusão de produtos.
- Validação dos campos obrigatórios e dos limites de caracteres no servidor e nos formulários.
- Confirmação antes da exclusão de um produto.
- Link Produtos no menu de navegação.

A página inicial continua utilizando preços e disponibilidade ilustrativos. Busca, comparação real de preços, autenticação, mapa, lista de compras, pedidos e painel do lojista ainda não estão implementados. Os demais links do menu representam funcionalidades previstas.

## Banco de dados

Nesta etapa, utilizamos o banco `cestou_p2` e a tabela provisória `produtos`.

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | INT | Chave primária, AUTO_INCREMENT |
| `nome` | VARCHAR(150) | NOT NULL |
| `marca` | VARCHAR(100) | NOT NULL |
| `embalagem` | VARCHAR(50) | NOT NULL |

O script de criação está em [`database/schema.sql`](database/schema.sql). Os campos de preço e estoque não fazem parte desta tabela provisória, pois futuramente dependerão do estabelecimento que comercializa o produto.

## Organização MVC

O projeto segue o MVC tradicional, com rotas Express direcionando as requisições aos Controllers:

- **Model:** `produtoModel.js` executa as consultas de listagem, busca por ID, cadastro, atualização e exclusão. As consultas utilizam parâmetros para receber os valores. A função `obterComparacao()` da P1 permanece com dados ilustrativos. O arquivo `conexao.js` concentra a configuração de conexão com o MySQL.
- **View:** apresenta a interface com EJS, HTML e Bootstrap. A página inicial fica em `src/views/cliente`, as telas do CRUD em `src/views/produtos` e os componentes compartilhados em `src/views/components`.
- **Controller:** recebe as requisições, consulta o Model e seleciona a View. O `produtoController.js` também valida os dados dos formulários antes de gravar no banco.
- **Routes:** associa endereços e métodos HTTP às funções dos Controllers. As rotas de produtos são registradas no Express pelo `app.js`.

O componente `header.ejs` abre o documento HTML, carrega os arquivos CSS e inclui o menu de navegação. O componente `footer.ejs` apresenta o rodapé, carrega o JavaScript do Bootstrap e encerra o documento HTML.

Fluxo do CRUD de produtos:

```text
Requisição HTTP
  ↓
produtoRoutes.js
  ↓
produtoController.js ↔ produtoModel.js ↔ conexao.js ↔ MySQL
  ↓
View EJS ou redirecionamento
  ↓
Resposta ao navegador
```

### Rotas implementadas

| Método | Rota | Finalidade |
|---|---|---|
| GET | `/` | Página inicial |
| GET | `/produtos` | Listar produtos |
| GET | `/produtos/cadastrar` | Exibir formulário de cadastro |
| POST | `/produtos/cadastrar` | Cadastrar produto |
| GET | `/produtos/editar/:id` | Exibir formulário de edição |
| POST | `/produtos/editar/:id` | Atualizar produto |
| POST | `/produtos/excluir/:id` | Excluir produto |

Estrutura do repositório (arquivos principais):

```text
cestou/
├── app.js                       # Servidor Express e registro das rotas
├── package.json                 # Dependências e comandos npm
├── package-lock.json            # Versões das dependências
├── .env.example                 # Modelo de configuração do banco
├── .gitignore                   # Arquivos ignorados pelo Git
├── README.md                    # Documentação do projeto
├── database/
│   └── schema.sql               # Criação do banco e da tabela
├── docs/
│   └── prototipos/cliente.pdf    # Protótipos da área do cliente
├── public/
│   ├── css/
│   │   ├── home.css             # Estilos da página inicial
│   │   └── style.css            # Reservado para a estilização global
│   ├── images/
│   └── js/
└── src/
    ├── controllers/
    │   ├── homeController.js    # Página inicial
    │   └── produtoController.js # Ações e validação do CRUD
    ├── models/
    │   ├── conexao.js           # Conexão com MySQL
    │   └── produtoModel.js      # Consultas e regras de negócio
    ├── routes/
    │   ├── homeRoutes.js        # Rota inicial
    │   └── produtoRoutes.js     # Rotas do CRUD
    └── views/
        ├── cliente/
        │   └── index.ejs        # Página inicial
        ├── components/
        │   ├── header.ejs
        │   ├── menu.ejs
        │   └── footer.ejs
        └── produtos/
            ├── index.ejs        # Listagem
            ├── cadastro.ejs     # Cadastro
            └── editar.ejs       # Edição
```

## Como instalar e rodar

### Pré-requisitos

- Node.js 22 ou superior e npm, compatíveis com as dependências do projeto.
- MySQL Server 8 em execução.
- Git para clonar o repositório.
- Acesso à internet para instalar as dependências e carregar o Bootstrap via CDN.
- MySQL Workbench (opcional, para gerenciar o banco).

### 1. Instalação

No terminal:

```bash
git clone https://github.com/FelypeFelps/cestou.git
cd cestou
npm ci
```

### 2. Criar o banco de dados

No MySQL Workbench, abra o arquivo `database/schema.sql` em File > Open SQL Script e execute todo o script. Isso criará o banco `cestou_p2` e a tabela `produtos`.

Também é possível executar o script pelo cliente MySQL no terminal, caso esteja instalado e disponível no PATH:

```bash
mysql -u root -p
```

Dentro do MySQL, execute `SOURCE` com o caminho completo do arquivo `database/schema.sql`. Por exemplo:

```sql
SOURCE C:/Projetos/Cestou/database/schema.sql;
```

Use o caminho correspondente à pasta do projeto no seu computador. Para conferir a criação:

```sql
USE cestou_p2;
SHOW TABLES;
```

### 3. Configurar a conexão

Crie o arquivo `.env` na raiz do projeto, copiando o conteúdo de `.env.example`.

No PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure os dados de acesso ao seu MySQL local:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=cestou_p2
```

Preencha `DB_PASSWORD` com a senha do seu usuário MySQL e ajuste os demais valores se necessário. Não publique o arquivo `.env`, pois ele contém credenciais. O arquivo `.env.example` deve permanecer sem senhas reais.

### 4. Executar a aplicação

```bash
npm start
```

Abra [http://localhost:3000](http://localhost:3000) no navegador e clique em Produtos no menu. A listagem também pode ser acessada diretamente em [http://localhost:3000/produtos](http://localhost:3000/produtos).

Para encerrar o servidor, pressione `Ctrl+C` no terminal.

### Desenvolvimento

Para reiniciar automaticamente o servidor quando os arquivos forem alterados:

```bash
npm run dev
```

Use `npm start` ou `npm run dev`, um de cada vez.

### Porta opcional

O servidor utiliza a porta `3000` por padrão. Para utilizar outra porta, acrescente ao `.env`:

```dotenv
PORT=3001
```

Depois de iniciar o servidor, acesse `http://localhost:3001`.

### Testes

Para verificar o CRUD manualmente:

1. Acesse a página de produtos e cadastre um produto com nome, marca e embalagem.
2. Confira se o produto aparece na listagem e na tabela do MySQL.
3. Abra a edição, altere um campo e confira o resultado na listagem.
4. Tente enviar um formulário com campos obrigatórios vazios ou apenas espaços.
5. Reinicie o servidor e confirme que os dados permanecem no banco.
6. Teste o cancelamento da exclusão e, em seguida, confirme a exclusão de um produto de teste.
7. Confira se a página inicial e o menu continuam funcionando.

O comando `npm test` executa `node --test`. Ainda não há testes automatizados versionados.

## Capturas de tela do CRUD

- [Listagem](docs/prints/01_produtos_cadastrados.png)
- [Cadastro](docs/prints/04_cadastro.png)
- [Edição](docs/prints/02_produto_edicao.png)
- [Exclusão](docs/prints/03_exclusao_produto.png)

## Protótipos

- [Protótipos da área do cliente (PDF)](docs/prototipos/cliente.pdf)

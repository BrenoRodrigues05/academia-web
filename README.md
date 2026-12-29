# Academia Web

Aplicação web para gestão de academia desenvolvida com React 19, TypeScript e Material UI.

O sistema centraliza autenticação, dashboard, alunos, personais, planos, matrículas, exercícios, treinos e loja em uma interface responsiva baseada em módulos independentes.

## Principais recursos

- Login e cadastro de alunos com validação.
- Cadastro com fluxo de pagamento PIX.
- Controle de acesso por perfil de usuário.
- Dashboard administrativo e visão para alunos.
- CRUD de alunos, personais, planos, matrículas, exercícios, treinos e produtos.
- Busca, filtros, paginação, estados de carregamento e mensagens de erro.
- Ativação e desativação de registros.
- Layout responsivo para desktop e dispositivos móveis.
- Tema escuro com identidade visual própria.
- Testes unitários de regras, serviços, hooks e rotas.

## Tecnologias

- React 19
- TypeScript
- Vite
- Material UI
- React Router DOM
- Axios
- React Hook Form
- Zod
- Vitest
- Testing Library
- jsdom

## Pré-requisitos

- Node.js 22
- npm
- Academia API disponível em execução

## Configuração da API

A URL base da API é definida no arquivo `.env`:

```env
VITE_API_URL=http://localhost:8080/api
```

Por padrão, a aplicação espera que a API esteja disponível em `http://localhost:8080/api`.

Os tokens JWT são armazenados no `localStorage` com a chave `academia.token`. O interceptor Axios envia o token no cabeçalho:

```http
Authorization: Bearer <token>
```

Quando a API responde com status `401`, o interceptor remove o token e redireciona o usuário para a tela de login.

## Instalação e execução

```powershell
git clone https://github.com/BrenoRodrigues05/academia-web.git
cd academia-web
npm install
npm run dev
```

A aplicação será iniciada pelo Vite. Normalmente fica disponível em `http://localhost:5173`.

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Executa a compilação TypeScript e o build de produção |
| `npm run preview` | Pré-visualiza o build de produção |
| `npm run lint` | Executa o ESLint |
| `npm run lint:fix` | Corrige problemas do ESLint quando possível |
| `npm run format` | Formata os arquivos com Prettier |
| `npm test` | Executa a suíte unitária |
| `npm run test:watch` | Executa os testes em modo watch |
| `npm run test:coverage` | Executa os testes e gera relatório de cobertura |

## Funcionalidades por módulo

### Dashboard

- Estatísticas de alunos, planos, personais e treinos para perfis administrativos.
- Atalhos para treinos e planos para usuários do tipo aluno.

### Autenticação

- Login com usuário e senha.
- Registro de aluno.
- Seleção de plano durante o cadastro.
- Exibição de dados de pagamento PIX.
- Persistência da sessão no navegador.
- Logout e redirecionamento.

### Alunos

- Listagem paginada.
- Busca por nome ou e-mail.
- Filtros por status, gênero e faixa etária.
- Cadastro, edição e exclusão.
- Ativação ou desativação.
- Permissões adicionais para usuários do tipo personal.

### Personais

- Cadastro e gerenciamento de personais.
- Informações como CREF, especialidade, contato e gênero.

### Planos

- Cadastro e gerenciamento de planos.
- Tipos mensal, trimestral e anual.
- Valor, descrição e imagem opcional.

### Matrículas

- Associação de alunos a planos.
- Definição do status da matrícula.

### Exercícios

- Cadastro e gerenciamento de exercícios.
- Associação a grupos musculares.
- Descrição dos movimentos.

### Treinos

- Criação de treinos para alunos.
- Associação de personal responsável.
- Período de vigência.
- Inclusão de exercícios com séries, repetições e descanso.
- Impede exercícios duplicados em um mesmo treino.

### Produtos e loja

- Administração de produtos, estoque e preços.
- Busca e filtro por disponibilidade.
- Visualização da loja por perfis autorizados.

## Controle de acesso

Os perfis disponíveis são:

- `SUPER_ADMIN`
- `ADMIN`
- `PERSONAL`
- `ALUNO`

| Rota | Perfis permitidos |
|---|---|
| `/dashboard` | Todos os usuários autenticados |
| `/produtos` | `SUPER_ADMIN`, `ADMIN` |
| `/alunos` | `SUPER_ADMIN`, `ADMIN`, `PERSONAL` |
| `/personais` | `SUPER_ADMIN`, `ADMIN` |
| `/planos` | `SUPER_ADMIN`, `ADMIN`, `PERSONAL`, `ALUNO` |
| `/loja` | `SUPER_ADMIN`, `ADMIN`, `ALUNO` |
| `/matriculas` | `SUPER_ADMIN`, `ADMIN`, `PERSONAL` |
| `/exercicios` | `SUPER_ADMIN`, `ADMIN`, `PERSONAL` |
| `/treinos` | `SUPER_ADMIN`, `ADMIN`, `PERSONAL`, `ALUNO` |
| `/register` | Usuário não autenticado |

Usuários não autenticados são redirecionados para a página de login. Usuários autenticados não podem acessar as rotas públicas e são impedidos de abrir rotas de perfil não autorizado.

## Arquitetura

O projeto utiliza uma arquitetura Feature-First.

```text
src/
├── api/                 # Instância Axios, interceptors e CRUD base
├── components/          # Componentes reutilizáveis de CRUD, UI e feedback
├── features/            # Módulos independentes da aplicação
│   ├── alunos/
│   ├── auth/
│   ├── dashboard/
│   ├── exercicios/
│   ├── loading/
│   ├── loja/
│   ├── matriculas/
│   ├── personais/
│   ├── planos/
│   └── treinos/
├── hooks/               # Hooks compartilhados
├── layouts/             # Layout principal da aplicação
├── providers/           # Providers globais
├── routes/              # Rotas públicas e protegidas
├── shared/              # Enums, tipos e recursos compartilhados
├── theme/               # Tema, paleta e tipografia
├── test/                # Configuração e testes unitários
├── App.tsx
└── main.tsx
```

Cada feature pode conter:

- `components`: componentes específicos da funcionalidade.
- `pages`: páginas associadas às rotas.
- `hooks`: gerenciamento de estado e operações.
- `api` ou `services`: comunicação com a API.
- `types`: tipos e contratos de dados.
- `validation`: schemas Zod de validação.

## Testes unitários

A suíte utiliza Vitest, Testing Library e jsdom.

Os testes atuais cobrem:

- Storage de token JWT.
- Serviços de autenticação e CRUD.
- Interceptors do Axios.
- Provider de autenticação.
- Hook `useCrud`.
- Schemas Zod de alunos, personais, planos, matrículas, exercícios, produtos, cadastro e treinos.
- Proteção de rotas públicas e privadas.

Execute:

```powershell
npm test
```

Para gerar o relatório de cobertura:

```powershell
npm run test:coverage
```

O relatório HTML será criado no diretório `coverage/`.

## Estrutura de telas

- `/`: login.
- `/register`: cadastro de aluno.
- `/dashboard`: visão geral.
- `/alunos`: gerenciamento de alunos.
- `/personais`: gerenciamento de personais.
- `/planos`: gerenciamento e consulta de planos.
- `/matriculas`: gerenciamento de matrículas.
- `/exercicios`: gerenciamento de exercícios.
- `/treinos`: gerenciamento ou consulta de treinos.
- `/produtos`: gerenciamento de produtos.
- `/loja`: loja da academia.

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---:|---|
| `VITE_API_URL` | Sim | URL base da Academia API |

## Autor

Breno Rodrigues

- Portfólio: https://www.brenorodriguesdev.com.br/
- GitHub: https://github.com/BrenoRodrigues05

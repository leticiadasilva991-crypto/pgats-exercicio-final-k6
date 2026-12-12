# Testes de performance da API eCommerce com k6

Suíte acadêmica de testes de performance em JavaScript para a API disponibilizada pelo professor: [ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api). A implementação da API não é alterada por este projeto: os testes observam seus contratos, latências e falhas existentes.

## Pré-requisitos e instalação

- Node.js 18 ou superior e npm, para executar a API.
- Grafana k6 instalado e disponível no `PATH` da máquina que executará a carga.
- PowerShell no Windows (os comandos abaixo usam essa sintaxe).

Em um terminal PowerShell, instale e inicie a API em um terminal separado:

```powershell
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
Set-Location .\ecommerce_performance_lab_api
npm install
npm start
```

A API usa armazenamento em memória, inicia em `http://localhost:3000` e repõe os dados de demonstração a cada reinício. O Swagger UI fica em `http://localhost:3000/api-docs` e a especificação OpenAPI em `http://localhost:3000/api-docs/openapi.json`. A conta demonstrativa documentada é `admin@ecommerce.local` / `123456`.

Em outro terminal, na raiz deste repositório, configure as credenciais se forem diferentes das padrão e execute:

```powershell
npm install
$env:BASE_URL = "http://localhost:3000"
$env:LOGIN_EMAIL = "admin@ecommerce.local"
$env:LOGIN_PASSWORD = "123456"
k6 run test/k6/index.js
```

`npm test` executa o mesmo cenário fechado. Os cenários também podem ser iniciados por `npm run test:closed`, `npm run test:open` ou `npm run test:both`. `k6` precisa estar instalado separadamente; `npm install` instala apenas as dependências Node deste repositório.

### Intensidade e modelos

| Variável | Padrão | Uso |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:3000` | Origem da API, sem `/api-docs`. |
| `LOGIN_EMAIL`, `LOGIN_PASSWORD` | `admin@ecommerce.local`, `123456` | Credenciais usadas pelo `setup()` para autenticar e preparar os dados. |
| `TEST_USER_PASSWORD` | `k6-password-2026` | Senha das contas exclusivas criadas dinamicamente para a execução. |
| `LOAD_MODEL` | `closed` | `closed`, `open` ou `both`. |
| `CLOSED_VUS` | `3` | VUs máximos do executor `ramping-vus`. |
| `RAMP_UP_SECONDS` | `10` | Duração da etapa de subida do modelo fechado. |
| `HOLD_SECONDS` | `15` | Duração da etapa de sustentação do modelo fechado. |
| `RAMP_DOWN_SECONDS` | `10` | Duração da etapa de descida do modelo fechado. |
| `THINK_TIME_SECONDS` | `1` | Pausa entre operações da jornada fechada; `0` desativa a pausa. |
| `OPEN_RATE` | `35` | Iterações por segundo do cenário `constant-arrival-rate`; cada iteração chama busca e pedidos. |
| `OPEN_DURATION_SECONDS` | `30` | Duração do cenário aberto. |
| `OPEN_PRE_ALLOCATED_VUS` | `max(50, OPEN_RATE × 3)` | VUs pré-alocados ao cenário aberto. |
| `OPEN_MAX_VUS` | `max(100, OPEN_RATE × 5)` | Limite de VUs do cenário aberto. Deve ser pelo menos o valor pré-alocado. |
| `RUN_LABEL` | `run` | Sufixo seguro para o resumo JSON da execução. |

Exemplo de execução aberta com configuração explícita:

```powershell
$env:LOAD_MODEL = "open"
$env:OPEN_RATE = "35"
$env:OPEN_DURATION_SECONDS = "30"
$env:RUN_LABEL = "aberto-01"
k6 run test/k6/index.js
```

O cenário fechado é uma jornada sequencial com think time e etapas ramp-up, sustentação e ramp-down. O cenário aberto usa taxa constante — não acrescenta `sleep()` às iterações para não alterar o ritmo de chegada configurado. No modo `both`, os dois executores atuam simultaneamente e aumentam a taxa global observada pela API.

## Limites SLO e interpretação do resultado

Cada rota exercitada tem thresholds para duração média de resposta (`endpoint_duration`, `avg<=400`, milissegundos) e taxa de respostas HTTP fora de 2xx (`endpoint_app_errors`, `rate<=0.01`), ambos etiquetados pela rota contratual. `endpoint_requests` é um Counter que contabiliza as chamadas. O k6 retorna código diferente de zero se algum threshold for violado. Isso é um resultado válido do ensaio, não motivo para modificar ou ocultar o comportamento da API.

A API de laboratório pode retornar lentidão ou HTTP 503 sob carga. Quando isso ocorrer, checks e thresholds devem falhar e o resumo precisa ser preservado; não reduza a carga nem transforme falhas em sucesso para obter um exit code zero. O ensaio não deve ser executado contra sistemas que não sejam a API local autorizada do exercício.

## Requisitos do enunciado e rastreabilidade

| # | Requisito | Implementação | Execução e comprovação |
| --- | --- | --- | --- |
| 1 | Ramp-up e ramp-down usando `stages` | `closedScenario` em [`test/k6/config/options.js`](./test/k6/config/options.js): subida, sustentação e descida parametrizadas. | `npm test` executado; o k6 reportou os três estágios e completou a descida. |
| 2 | Think Time com `sleep` no modelo fechado | `closedJourney()` em [`test/k6/scenarios/closed.js`](./test/k6/scenarios/closed.js) chama `sleep(config.thinkTimeSeconds)` após as requisições. | Jornada fechada executada com o think time padrão; 9 iterações completas no resultado final. |
| 3 | Checks de status HTTP e conteúdo | `checkResponse()` em [`test/k6/helpers/checks.js`](./test/k6/helpers/checks.js). | Fechado: 178 checks aprovados e nenhum reprovado; aberto: checks das respostas 503 registraram falhas. |
| 4 | Threshold por endpoint: média ≤ 400 ms e erros ≤ 1% | `endpointThresholds()` em [`test/k6/helpers/metrics.js`](./test/k6/helpers/metrics.js): `avg<=400` e `rate<=0.01`. | Fechado: thresholds aprovados. Aberto: `/search/products` violou a média e `/orders` violou a taxa de erros em duas execuções. |
| 5 | Dados únicos dinâmicos para cadastro | `uniqueCustomer()` em [`test/k6/helpers/identity.js`](./test/k6/helpers/identity.js) gera nome/e-mail únicos; `prepareData()` cadastra-os. | `POST /auth/register` foi exercitado no `setup()` dos modelos fechado e aberto. |
| 6 | Reaproveitar JWT e IDs de requests anteriores | [`test/k6/setup.js`](./test/k6/setup.js) compartilha tokens e o ID do produto criado com as jornadas. | A jornada fechada consultou detalhe/estoque com o ID preparado e usou JWT nos endpoints protegidos; checks concluídos sem falha. |
| 7 | Variáveis de URL, credenciais e intensidade | [`test/k6/config/env.js`](./test/k6/config/env.js) valida URL, credenciais, VUs, taxa, duração e tempos. | Execuções usaram `LOAD_MODEL=open`, `OPEN_RATE=35`, `OPEN_DURATION_SECONDS=35` e `RUN_LABEL`; credenciais padrão foram aceitas pela API local. |
| 8 | Data Driven com `SharedArray` e JSON externo | [`test/k6/helpers/data.js`](./test/k6/helpers/data.js) carrega [`test/k6/fixtures/massa_de_testes.json`](./test/k6/fixtures/massa_de_testes.json). | Consultas dos casos externos foram usadas nas jornadas; checks de conteúdo passaram no ensaio fechado. |
| 9 | `setup()` para autenticação e preparação | `setup()` em [`test/k6/index.js`](./test/k6/index.js) delega a `prepareData()` em [`test/k6/setup.js`](./test/k6/setup.js). | Executado antes dos cenários: login administrativo, cadastros/logins únicos e criação do produto de teste. |
| 10 | Métricas `Trend`, `Rate` e `Counter` | [`test/k6/helpers/metrics.js`](./test/k6/helpers/metrics.js) registra duração, erros e requisições. | As séries aparecem nos resumos JSON; os thresholds foram avaliados por endpoint pelo k6. |
| 11 | Modelo fechado com `ramping-vus` | `closedScenario` em [`test/k6/config/options.js`](./test/k6/config/options.js). | `npm test` executado com 3 VUs máximos, stages e 9 iterações completas. |
| 12 | Modelo aberto com `constant-arrival-rate` | `openScenario` em [`test/k6/config/options.js`](./test/k6/config/options.js); `openWorkload()` em [`test/k6/scenarios/open.js`](./test/k6/scenarios/open.js). | Duas execuções a 35 iterações/s por 35 s; ambas registraram violações reais e exit code 99 por thresholds. |
| 13 | Módulos de serviços, cenários, configuração, métricas e utilitários | [`test/k6/services/`](./test/k6/services), [`test/k6/scenarios/`](./test/k6/scenarios), [`test/k6/config/`](./test/k6/config), [`test/k6/helpers/`](./test/k6/helpers) e [`test/k6/index.js`](./test/k6/index.js). | `k6 inspect` e as execuções dos dois modelos carregaram a suíte modular. |

O código e os dados comprovam a implementação. A execução real, os endpoints que excederam o SLO e seus valores medidos estão registrados separadamente em [`test/k6/evidencias.md`](./test/k6/evidencias.md), com os resumos JSON em `test/k6/results/`.

## Dashboard HTML nativo do k6

O k6 2.x exporta o dashboard HTML nativo quando `K6_WEB_DASHBOARD` e `K6_WEB_DASHBOARD_EXPORT` estão definidos. O diretório `test/k6/results` já existe no repositório:

```powershell
$env:LOAD_MODEL = "open"
$env:OPEN_DURATION_SECONDS = "35"
$env:RUN_LABEL = "dashboard"
$env:K6_WEB_DASHBOARD = "true"
$env:K6_WEB_DASHBOARD_PERIOD = "5s"
$env:K6_WEB_DASHBOARD_EXPORT = "test/k6/results/dashboard.html"
k6 run test/k6/index.js
```

O dashboard exportado é [`test/k6/results/dashboard.html`](./test/k6/results/dashboard.html); resumos em JSON são gravados como `summary-<RUN_LABEL>.json`. Para confirmar ou atualizar os resultados, altere `RUN_LABEL` e o caminho de exportação antes de uma nova execução. A execução pode terminar com falha de threshold e ainda assim produzir os artefatos.

## Evidências

Consulte [`test/k6/evidencias.md`](./test/k6/evidencias.md) para metodologia, ambiente medido, requests válidas, resultados por endpoint, comparação com SLO, trechos relevantes e conclusões. Os resultados são específicos da máquina e da execução; não representam garantia de desempenho em outro ambiente.

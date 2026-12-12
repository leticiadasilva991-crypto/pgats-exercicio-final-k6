# Evidências dos testes de performance

## Escopo e método

Os testes foram escritos para a API de laboratório indicada pelo professor, sem alterar sua implementação: [ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api). O contrato foi conferido no Swagger/OpenAPI local (`/api-docs/openapi.json`) e no README público da API. O Swagger declara `GET /search/products` com filtros de consulta e `GET /orders` protegido por JWT, ambos com resposta normal `200`.

O modelo fechado verifica uma jornada autenticada com listagem e busca de produtos, detalhe/estoque, categorias, usuário, carrinho e pedidos, incluindo `sleep()` entre operações. O modelo aberto executa uma iteração a cada segundo definido por `OPEN_RATE`; cada iteração chama `GET /search/products` e `GET /orders`. Dessa forma, a taxa aberta padrão de 35 iterações/s demanda nominalmente 70 requests/s ao serviço. Não há think time no modelo aberto.

Todos os requests são medidos por rota. A métrica `endpoint_duration` registra duração em milissegundos; `endpoint_app_errors` marca respostas fora de 2xx (incluindo os 503 da aplicação); e `endpoint_requests` conta as chamadas. Os thresholds são avaliados independentemente por endpoint:

```js
thresholds[`endpoint_duration${selector}`] = ['avg<=400'];
thresholds[`endpoint_app_errors${selector}`] = ['rate<=0.01'];
```

O código preserva as falhas como resultado do teste: um threshold violado faz o k6 encerrar com status diferente de zero. Não foram removidos erros, alterados limites ou modificadas rotas da API.

## Ambiente e configuração executada

- Data das medições: 8 de dezembro de 2026.
- Sistema do executor: Windows, `k6 v2.4.0 (windows/amd64)`, Node.js `v24.14.1`.
- API: `http://localhost:3000`; `GET /status` respondeu `{"status":"ok","execution":"local",...}` e o OpenAPI local declarou versão `3.0.3` da especificação e API `1.0.0`.
- Credenciais de demonstração documentadas pela API: `admin@ecommerce.local` / `123456`. O token não é reproduzido neste documento.
- Perfil fechado final: `ramping-vus`, até 3 VUs; ramp-up 10 s, sustentação 15 s, ramp-down 10 s; think time padrão 1 s.
- Perfil aberto de confirmação: `constant-arrival-rate`, 35 iterações/s durante 35 s, 105 VUs pré-alocados e 175 VUs máximos; cada iteração chama os dois endpoints monitorados.
- Os resumos JSON foram gerados pelo `handleSummary()` e sanitizados para não armazenar `setup_data` nem tokens JWT.

Comandos de confirmação executados:

```powershell
k6 run -e LOAD_MODEL=open -e OPEN_RATE=35 -e OPEN_DURATION_SECONDS=35 -e RUN_LABEL=open-confirm-01 test/k6/index.js
k6 run -e LOAD_MODEL=open -e OPEN_RATE=35 -e OPEN_DURATION_SECONDS=35 -e RUN_LABEL=open-confirm-02 test/k6/index.js
```

O primeiro comando também habilitou `K6_WEB_DASHBOARD=true`, `K6_WEB_DASHBOARD_PERIOD=5s` e `K6_WEB_DASHBOARD_EXPORT=test/k6/results/dashboard.html`. As duas execuções abertas terminaram com exit code 99 por quebra de thresholds; essa falha é a constatação do SLO, não uma falha de execução do k6.

## Achados por endpoint — carga aberta

O SLO é média de duração **≤ 400 ms** e taxa de erros HTTP da aplicação **≤ 1%**. Valores abaixo vêm das séries por endpoint nos resumos JSON.

| Execução | Endpoint/métrica | Requests | Média (ms) | Erros | Resultado SLO |
| --- | --- | ---: | ---: | ---: | --- |
| `open-confirm-01` | `GET /search/products` | 1.224 | 1.787,31 | 0,00% | **Falha:** média > 400 ms |
| `open-confirm-01` | `GET /orders` | 1.224 | 60,00 | 26,06% | **Falha:** erros > 1% |
| `open-confirm-02` | `GET /search/products` | 1.226 | 1.780,03 | 0,00% | **Falha:** média > 400 ms |
| `open-confirm-02` | `GET /orders` | 1.226 | 59,88 | 26,67% | **Falha:** erros > 1% |

As violações se repetiram nas duas execuções independentes. Em `/search/products`, a média foi aproximadamente **4,45 vezes** o limite de 400 ms na primeira confirmação e **4,45 vezes** na segunda. Em `/orders`, a taxa de erros foi aproximadamente **26 vezes** o limite de 1%.

Na implementação pública da API ([`src/app.js`](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/app.js) e [`src/utils/performance.js`](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/utils/performance.js)), `GET /search/products` usa o perfil `abrupt-latency`, que passa a atrasar 2 s quando a taxa global ultrapassa 60 requests/s. `GET /orders` usa `gradual-errors`, que introduz erros quando a taxa ultrapassa 30 requests/s. A carga aberta exercitou essas condições sem mudar os códigos ou os dados de execução da API. O resultado observado é compatível com esses perfis: o percentil mediano de busca ficou perto de 2 s, e os erros de pedidos foram respostas HTTP 503. A proporção exata varia por causa da aleatoriedade da API.

As métricas não devem ser interpretadas como performance universal: são observações desta máquina, versão, estado em memória e janela de carga.

## Resultado do modelo fechado

`npm test` executou o perfil padrão fechado com ramp-up e ramp-down. Na execução final (`summary-closed-final-confirm.json`), completaram-se **9 iterações**, sem iteração interrompida; houve **178 checks aprovados e 0 reprovados**. Todos os thresholds por endpoint passaram:

| Endpoint | Média (ms) | Taxa de erros | Thresholds |
| --- | ---: | ---: | --- |
| `POST /auth/register` | 34,99 | 0% | Passou |
| `POST /auth/login` | 27,81 | 0% | Passou |
| `GET/POST /products` | 52,81 | 0% | Passou |
| `GET /search/products` | 58,92 | 0% | Passou |
| `GET /products/{id}` | 2,21 | 0% | Passou |
| `GET /products/{id}/stock` | 1,73 | 0% | Passou |
| `GET /categories` | 0,74 | 0% | Passou |
| `GET /auth/me` | 1,01 | 0% | Passou |
| `GET /cart` | 1,83 | 0% | Passou |
| `GET /orders` | 60,10 | 0% | Passou |
| `GET /users/me` | 1,65 | 0% | Passou |

`GET/POST /products` aparece como uma única rota nos thresholds porque as métricas são agrupadas pelo endpoint `/products`; nesse teste, inclui a criação do produto de preparação feita uma vez pelo `setup()` e as listagens da jornada. A carga fechada é baixa e não deve ser comparada à carga aberta como se fossem o mesmo perfil.

## Exemplos de requests válidas

Os exemplos refletem os contratos do Swagger e as chamadas realizadas pelos serviços da suíte. O endpoint de pedidos pode responder 503 sob carga mesmo quando o request está correto.

Cadastro de usuário (a suíte gera um e-mail exclusivo a cada preparação):

```powershell
# Troque o sufixo do e-mail se repetir este exemplo.
$body = '{"name":"Cliente k6 exemplo","email":"cliente-exemplo-20261208@example.test","password":"k6-password-2026"}'
Invoke-RestMethod -Uri "http://localhost:3000/auth/register" -Method Post -ContentType "application/json" -Body $body
```

Autenticação e busca pública:

```powershell
$login = Invoke-RestMethod -Uri "http://localhost:3000/auth/login" -Method Post -ContentType "application/json" -Body '{"email":"admin@ecommerce.local","password":"123456"}'
$login.token
Invoke-RestMethod -Uri "http://localhost:3000/search/products?q=Notebook&page=1&limit=10&category=Computers"
```

Consulta autenticada de pedidos:

```powershell
$headers = @{ Authorization = "Bearer $($login.token)" }
Invoke-RestMethod -Uri "http://localhost:3000/orders" -Headers $headers
```

O `setup()` também envia `POST /products` com JWT administrativo e um produto válido da massa externa (`categoryId`, preço e estoque válidos), guarda o `id` da resposta e o reutiliza em `GET /products/{id}` e `GET /products/{id}/stock`.

## Dashboard e artefatos de resultados

O dashboard HTML nativo do k6 foi exportado durante `open-confirm-01` para [`results/dashboard.html`](./results/dashboard.html). O arquivo exportado tem 167.704 bytes e começa com `<!doctype html>`; foi gerado com o período de agregação de 5 s. Os resumos por execução estão em:

- [`results/summary-open-confirm-01.json`](./results/summary-open-confirm-01.json)
- [`results/summary-open-confirm-02.json`](./results/summary-open-confirm-02.json)
- [`results/summary-closed-final-confirm.json`](./results/summary-closed-final-confirm.json)

Os resumos JSON registram séries e resultados dos thresholds por endpoint e omitem intencionalmente os dados do `setup()` para não persistir JWTs. O HTML nativo também foi verificado quanto à presença de token.

## Matriz de rastreabilidade — implementação, execução e comprovação

| # | Requisito | Implementado | Executado | Comprovação |
| --- | --- | --- | --- | --- |
| 1 | Ramp-up/ramp-down com stages | Sim: `closedScenario` em `config/options.js`. | Sim: `npm test` executou os 3 stages. | Saída do k6 e resumo fechado, com 9 iterações concluídas. |
| 2 | Think time no modelo fechado | Sim: `sleep()` em `scenarios/closed.js`. | Sim: jornada fechada executada com o padrão de 1 s. | Iterações e checks do resumo fechado; chamada `sleep()` no código. |
| 3 | Checks de status e conteúdo | Sim: `checkResponse()` e validadores por rota. | Sim: checks dos dois modelos. | Fechado 178/178 aprovados; 503 no aberto aparecem como checks reprovados. |
| 4 | Thresholds SLO por endpoint | Sim: `avg<=400` e `rate<=0.01`. | Sim: avaliados nos dois modelos. | JSONs mostram aprovação no fechado e violações repetidas no aberto. |
| 5 | Cadastro dinâmico único | Sim: timestamp + aleatoriedade em `uniqueCustomer()`. | Sim: setup registrou contas nos três ensaios principais. | Séries de `/auth/register` nos JSONs; resposta validada como 201. |
| 6 | Reuso de JWTs e IDs | Sim: setup retorna JWTs e ID criado. | Sim: jornada fechada chamou recursos protegidos e detalhe/estoque. | Checks fechados concluídos sem falhas nos endpoints protegidos. |
| 7 | Variáveis de ambiente | Sim: `config/env.js`. | Sim: modelo, taxa, duração e rótulos foram passados via ambiente. | Comandos registrados acima e valores do executor no JSON de cada rodada. |
| 8 | `SharedArray` e JSON externo | Sim: `helpers/data.js` + fixture JSON. | Sim: casos de busca usados nas duas jornadas. | Conteúdo dos endpoints validado pelos checks fechados. |
| 9 | `setup()` de autenticação/preparação | Sim: `index.js` → `prepareData()`. | Sim: executado antes de cada cenário. | Requests de login, registro e criação aparecem nas séries dos resumos. |
| 10 | `Trend`, `Rate` e `Counter` | Sim: `helpers/metrics.js`. | Sim: emitidos em todas as execuções. | Resumos contêm duração, taxa de erros e contagem de requests. |
| 11 | Modelo fechado `ramping-vus` | Sim: `closedScenario`. | Sim: `npm test`. | Saída do executor e `summary-closed-final-confirm.json`. |
| 12 | Modelo aberto `constant-arrival-rate` | Sim: `openScenario`. | Sim: duas confirmações de 35 iterações/s por 35 s. | Ambos os JSONs mostram os dois SLOs violados; exit code 99. |
| 13 | Modularização | Sim: diretórios config, services, scenarios e helpers. | Sim: `k6 inspect` e testes carregaram o entrypoint. | Arquivos listados no README e execuções reais dos dois modelos. |

## Conclusão

Sob carga fechada de 3 VUs, os endpoints medidos ficaram dentro dos SLOs nesta execução. Sob carga aberta de aproximadamente 70 requests/s, `GET /search/products` e `GET /orders` violaram os limites em ambas as confirmações por motivos distintos: lentidão média e respostas de erro, respectivamente. Isso confirma problemas presentes na API de laboratório e preservados intencionalmente pela suíte. O resultado reproduzível é, portanto, um teste aberto com thresholds falhos, não um sinal para enfraquecer os critérios.

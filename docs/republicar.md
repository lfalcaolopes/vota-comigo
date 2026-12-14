# Republicar a versão completa

Como colocar o Quem Vota Comigo de volta no ar como ele funcionava até o arquivamento, em dezembro de 2026. A versão completa está na tag `v1-final` (commit `04723d1`). A versão publicada depois disso é uma demonstração estática, sem API nem banco.

## Situação desde o arquivamento

- A produção na Vercel segue a branch `arquivo`, configurada como Production Branch do projeto `vota-comigo-web`. Ela serve o site a partir do snapshot estático em `apps/web/public/archive-data`, sem API nem banco.
- O `master` guarda a versão completa e este runbook. O CI dele só valida lint, build e testes; os deploys da API e do web são manuais (ver [Deploy](#deploy)).
- O projeto `vota-comigo-prod` do Google Cloud foi desligado em dezembro de 2026, junto com o Cloud Run e os segredos.
- O projeto do Neon ainda existe, sem nada que o use, e pode ser excluído a qualquer momento. O dump de 05/12/2026 é o estado final do banco: o site não teve uso depois dele.
- As variáveis do GitHub ligadas ao Google Cloud foram apagadas. Continuam `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` e o segredo `VERCEL_TOKEN`.

O projeto não depende dos serviços usados em 2026. A API é um container Docker, o banco é um PostgreSQL 16 com pgvector e o web é um app Next.js. Qualquer provedor que ofereça essas três coisas serve.

## O que a versão completa usava em 2026

| Peça | Serviço | Observação |
| --- | --- | --- |
| Web (Next.js, `apps/web`) | Vercel, região `gru1` | O deploy automático do `master` está desligado em `apps/web/vercel.json`; o de produção era feito pelo CI |
| API (NestJS, `apps/api`) | Google Cloud Run | Imagem gerada pelo `Dockerfile` da raiz, porta 8080 |
| Banco | Neon, PostgreSQL 16 com pgvector | Restaurado a partir do dump, ver abaixo |
| Erros | Sentry | Opcional: sem DSN, o Sentry não inicializa |
| Visitas | Umami Cloud e Vercel Analytics | O `data-website-id` do Umami está fixo em `apps/web/src/shared/analytics/umami-script.tsx` |
| Busca semântica e resumos de IA | OpenRouter | Opcional: sem chave, a busca por embedding fica desligada |

## Variáveis de ambiente

Os valores ficam fora do repositório. Os nomes estão em `apps/api/.env.example` e `apps/web/.env.example`.

API:

- `DATABASE_URL`: connection string do PostgreSQL (no Neon, com `sslmode=require`)
- `PORT`: porta HTTP do container (8080 no `Dockerfile`)
- `WEB_ORIGIN`: origem do site, para o CORS
- `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_EMBEDDING_MODEL`: opcionais
- `SENTRY_DSN`, `SENTRY_TRACES_SAMPLE_RATE`: opcionais

Web:

- `NEXT_PUBLIC_API_BASE_URL`: URL pública da API
- `NEXT_PUBLIC_SITE_URL`: URL pública do site
- `NEXT_PUBLIC_SENTRY_DSN`: opcional
- `SENTRY_ORG`, `SENTRY_PROJECT`: usados no build para enviar source maps

## Banco

### Caminho rápido: restaurar o dump

O dump completo do Neon, feito em 05/12/2026, está em `vota-comigo-neon-2026-12-05.dump` (formato custom do `pg_dump`, 18 MB, guardado fora do repositório). É o estado final do banco antes da exclusão do Neon. Ele contém as 31 tabelas dos schemas `public` e `drizzle`, incluindo `apuracao_snapshot`, `matcher_start` e `matcher_completion`, e o histórico de migrations do Drizzle.

```sh
psql "$DATABASE_URL" -c "create extension if not exists vector"
pg_restore --no-owner --no-acl -d "$DATABASE_URL" vota-comigo-neon-2026-12-05.dump
```

Com o `pg_restore` 17 ou mais novo contra um servidor 16, aparece um erro sobre `transaction_timeout`. Ele é inofensivo e pode ser ignorado.

Para conferir a restauração, compare a contagem de linhas de cada tabela com a lista abaixo, que é a do Neon no momento do dump:

```txt
drizzle.__drizzle_migrations 27
public.apuracao_snapshot 18
public.cota_categoria 20
public.cota_cobertura 12
public.cota_mediana_uf 324
public.deputado 2324
public.deputado_cota_comparacao 1251
public.deputado_cota_uso 2324
public.deputado_exercicio_intervalo 5680
public.deputado_gasto_cota 7448
public.deputado_gasto_cota_sigepa 1135
public.deputado_historico 21549
public.deputado_orgao 44265
public.deputado_presenca 1852
public.deputado_proposicao_assinada 6970
public.ingestion_step_run 22
public.legislatura 58
public.matcher_completion 111
public.matcher_start 302
public.orgao 3870
public.partido 68
public.proposicao 1282
public.proposicao_computavel 516
public.proposicao_embedding 516
public.proposicao_resumo_ia 512
public.proposicao_tema 2089
public.proposicao_tipo 98
public.tema 30
public.votacao 3909
public.votacao_proposicao 4082
public.votacao_votos 3909
```

### Caminho longo: refazer a ingestão

Use este caminho se o dump não estiver disponível ou se quiser dados mais novos.

```sh
pnpm install
pnpm db:migrate
pnpm download:csvs
pnpm ingest
```

Os CSVs não foram guardados. O download é refeito a partir de `dadosabertos.camara.leg.br`, e a Câmara atualiza os arquivos todos os dias, então os números podem sair um pouco diferentes dos de 2026 (ver ADR 022 sobre dumps truncados). Os resumos de IA já gerados estão versionados em `apps/api/data/generated/proposicao-resumos/` e não precisam do OpenRouter para serem carregados.

## Deploy

1. Fazer checkout da tag: `git checkout v1-final`, ou usar o `master`, que tem o mesmo código mais este runbook.
2. Criar um PostgreSQL 16 com a extensão `vector` e restaurar o banco como descrito acima.
3. Gerar a imagem da API a partir da raiz do repositório (`docker build -t vota-comigo-api .`) e publicá-la num serviço de containers, com as variáveis de ambiente da API.
4. Publicar `apps/web` num host de Next.js, com as variáveis do web apontando para a URL da API, e fazer o deploy de produção.
5. Atualizar `WEB_ORIGIN` na API com o domínio final e conferir o DNS de `quemvotacomigo.com.br`.

### Pelo CI, com Google Cloud Run e Vercel

O workflow `CI/CD` do `master` faz os dois deploys quando disparado à mão (Actions → CI/CD → Run workflow), com as opções `deploy_api` e `deploy_web`.

1. Criar um projeto no Google Cloud com Cloud Run, os segredos `app-db-url` e `openrouter-api-key` no Secret Manager, uma conta de serviço para o deploy e outra para o runtime, e um Workload Identity Pool ligado ao repositório no GitHub.
2. Recriar as variáveis do repositório no GitHub: `GCP_PROJECT`, `GCP_REGION`, `DEPLOY_SA`, `RUNTIME_SA`, `WIF_PROVIDER` e `WEB_ORIGIN` (as origens do site separadas por vírgula).
3. Rodar o workflow com `deploy_api` e anotar a URL do serviço no Cloud Run.
4. Na Vercel, apontar `NEXT_PUBLIC_API_BASE_URL` para essa URL e trocar a Production Branch de `arquivo` para `master`.
5. Rodar o workflow com `deploy_web`. Ele usa `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` e `VERCEL_TOKEN`; se o token tiver expirado, gere outro na Vercel.

Para voltar ao arquivo depois, basta trocar a Production Branch de volta para `arquivo` e promover o último deploy dela.

## Validar localmente antes do deploy

O teste usado no arquivamento foi este: restaurar o dump num banco local, subir a API contra ele e rodar o E2E do web.

```sh
pnpm db:up
psql postgresql://vota_comigo:vota_comigo@localhost:5432/vota_comigo -c "create database vota_comigo_v1"
pg_restore --no-owner --no-acl -d postgresql://vota_comigo:vota_comigo@localhost:5432/vota_comigo_v1 vota-comigo-neon-2026-12-05.dump

pnpm --filter @vota-comigo/shared-types build
pnpm --filter api build
DATABASE_URL=postgresql://vota_comigo:vota_comigo@localhost:5432/vota_comigo_v1 PORT=3001 \
  WEB_ORIGIN=http://127.0.0.1:3000 node apps/api/dist/apps/api/src/main.js

NEXT_PUBLIC_API_BASE_URL=http://localhost:3001 pnpm --filter web test:e2e
```

A API precisa estar em `localhost:3001`, porque vários specs fixam essa URL nos mocks. Na tag `v1-final`, 64 de 70 testes passam. Os 6 que falham procuram textos que a interface não tem mais ("Copiar em texto", "Nenhum comparável neste estado", "acima da mediana"). O CI não roda o E2E, então essa defasagem não foi detectada antes do arquivamento.

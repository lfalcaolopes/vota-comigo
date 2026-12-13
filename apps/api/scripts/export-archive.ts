import 'dotenv/config';

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { NestFactory } from '@nestjs/core';
import {
  deputadoFaixaEtariaSchema,
  deputadoSexoSchema,
  feedOrdenacao,
} from '@vota-comigo/shared-types';
import { sql } from 'drizzle-orm';

import { AppModule } from '@/app.module';
import { ComparativoDeputadosService } from '@/comparativo-deputados/comparativo-deputados.service';
import { CotaService } from '@/cota/cota.service';
import { DeputadosService } from '@/deputados/deputados.service';
import {
  MATCHER_REPOSITORY,
  type MatcherRepository,
} from '@/matcher/matcher.repository';
import { ProposicoesService } from '@/proposicoes/proposicoes.service';
import type { DrizzleDatabase } from '@/shared/database/client';
import { DATABASE } from '@/shared/database/database.module';

const OUTPUT_DIR = resolve(__dirname, '../../web/public/archive-data');

const SAMPLE_DEPUTADOS = [
  74646, 204495, 204544, 220715, 204515, 123756, 160553, 160541, 73701, 204374,
  204507, 206018, 73441, 62881, 220705, 92346, 74173, 178854, 220645, 178905,
  220611, 74374, 107283, 220639, 220568, 204408, 178873, 220537, 160674, 204436,
  160672, 178910, 204546, 74317, 204536, 74784, 156190, 74428, 204453, 209787,
  122974, 73486, 220633, 74693, 204535, 204360, 220579, 204534, 160976, 137070,
  220558,
];

const MATCHER_PROPOSICOES = [
  14493, 2088351, 2122076, 2192459, 2209381, 2220292, 2270789, 534328, 15460,
  345311, 2357053, 2196833, 2270800, 2358548, 2487436,
];

const ALL = { limit: 100_000, offset: 0 };

function write(path: string, data: unknown): void {
  const file = resolve(OUTPUT_DIR, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data));
}

async function tryLoad<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    console.warn('ignorado:', (error as Error).message);
    return null;
  }
}

async function exportDeputados(
  service: DeputadosService,
  comparativo: ComparativoDeputadosService,
): Promise<void> {
  const sample = new Set(SAMPLE_DEPUTADOS);
  const idsOf = async (
    filters: Parameters<DeputadosService['feed']>[0],
  ): Promise<number[]> =>
    (await service.feed(filters, ALL)).items
      .map((item) => item.externalIdDeputado)
      .filter((id) => sample.has(id));

  const { items } = await service.feed({}, ALL);
  const cards = items.filter((item) => sample.has(item.externalIdDeputado));
  const ufs = [
    ...new Set(cards.map((card) => card.siglaUf).filter(Boolean)),
  ] as string[];
  const partidos = [
    ...new Set(cards.map((card) => card.siglaPartido).filter(Boolean)),
  ] as string[];

  const membership = {
    emAtividade: await idsOf({ emAtividade: true }),
    uf: Object.fromEntries(
      await Promise.all(
        ufs.map(async (uf) => [uf, await idsOf({ ufs: [uf] })] as const),
      ),
    ),
    partido: Object.fromEntries(
      await Promise.all(
        partidos.map(
          async (partido) =>
            [partido, await idsOf({ partidos: [partido] })] as const,
        ),
      ),
    ),
    sexo: Object.fromEntries(
      await Promise.all(
        deputadoSexoSchema.options.map(
          async (sexo) => [sexo, await idsOf({ sexo })] as const,
        ),
      ),
    ),
    faixaEtaria: Object.fromEntries(
      await Promise.all(
        deputadoFaixaEtariaSchema.options.map(
          async (faixa) =>
            [faixa, await idsOf({ faixasEtarias: [faixa] })] as const,
        ),
      ),
    ),
  };

  write('deputados/feed.json', {
    items: cards,
    order: {
      nome: cards.map((card) => card.externalIdDeputado),
      'menor-uso-cota': await idsOf({ sort: 'menor-uso-cota' }),
    },
    membership,
  });

  const discovery = await service.discovery();
  write('deputados/discovery.json', {
    ...discovery,
    items: discovery.items.filter((item) =>
      sample.has(item.externalIdDeputado),
    ),
  });

  for (const id of SAMPLE_DEPUTADOS) {
    console.log('deputado', id);
    const perfil = await service.perfil(id);
    write(`deputados/${id}/perfil.json`, perfil);
    write(`deputados/${id}/ceap.json`, await service.ceap(id));

    const range = perfil.validYearRange ?? { startYear: 1, endYear: 0 };
    for (let year = range.startYear; year <= range.endYear; year++) {
      const [ceap, orgaos, proposicoesAssinadas, discursos] = await Promise.all(
        [
          tryLoad(() => service.ceap(id, year)),
          tryLoad(() => service.orgaos(id, year)),
          tryLoad(() => service.proposicoesAssinadas(id, year)),
          tryLoad(() => service.discursos(id, year)),
        ],
      );
      if (ceap) write(`deputados/${id}/ceap-${year}.json`, ceap);
      if (orgaos) write(`deputados/${id}/orgaos-${year}.json`, orgaos);
      if (proposicoesAssinadas)
        write(
          `deputados/${id}/proposicoes-assinadas-${year}.json`,
          proposicoesAssinadas,
        );
      if (discursos) write(`deputados/${id}/discursos-${year}.json`, discursos);
    }

    const parceiro = SAMPLE_DEPUTADOS.find((other) => other !== id) as number;
    const { items: comparados } = await comparativo.comparativo([id, parceiro]);
    write(
      `deputados/${id}/comparativo.json`,
      comparados.find((item) => item.externalIdDeputado === id),
    );
  }
}

async function exportProposicoes(
  service: ProposicoesService,
  db: DrizzleDatabase,
): Promise<number[]> {
  const idsOf = async (
    ordenacao: (typeof feedOrdenacao.options)[number],
    tema?: number,
  ): Promise<number[]> =>
    (await service.feed(ALL.limit, 0, ordenacao, tema)).items.map(
      (item) => item.externalIdProposicao,
    );

  const { items } = await service.feed(ALL.limit, 0, 'mais-votadas');
  const temas = await service.temasDisponiveis();

  const searchRows = await db.execute<{
    id: string;
    sigla: string | null;
    numero: number | null;
    ano: number | null;
    texto: string;
  }>(sql`
    select p.external_id_proposicao as id, p.sigla_tipo as sigla, p.numero, p.ano,
      coalesce(p.ementa, '') || ' ' || coalesce(p.keywords, '') || ' ' ||
      case when r.generation_status = 'generated' and r.review_status = 'approved'
        and r.resumo_card is not null
        then r.resumo_card || ' ' || coalesce(r.resumo_detalhe, '') else '' end as texto
    from proposicao_computavel c
    join proposicao p on p.id = c.proposicao_id
    left join proposicao_resumo_ia r on r.proposicao_id = p.id`);

  write('proposicoes/feed.json', {
    items,
    order: Object.fromEntries(
      await Promise.all(
        feedOrdenacao.options.map(
          async (ordenacao) => [ordenacao, await idsOf(ordenacao)] as const,
        ),
      ),
    ),
    membership: {
      tema: Object.fromEntries(
        await Promise.all(
          temas.items.map(
            async ({ externalCodTema }) =>
              [
                externalCodTema,
                await idsOf('mais-votadas', externalCodTema),
              ] as const,
          ),
        ),
      ),
    },
    search: Object.fromEntries(
      [...searchRows].map((row) => [
        row.id,
        { siglaTipo: row.sigla, numero: row.numero, ano: row.ano, texto: row.texto },
      ]),
    ),
  });
  write('proposicoes/temas.json', temas);

  for (const item of items) {
    const id = item.externalIdProposicao;
    write(`proposicoes/${id}.json`, await service.detalhe(id));
  }

  return items.map((item) => item.externalIdProposicao);
}

async function exportMatcher(repository: MatcherRepository): Promise<void> {
  const sample = new Set(SAMPLE_DEPUTADOS);
  const deputados = (
    await repository.loadDeputadosByEscopoWithHistorico('nacional', 'SP')
  ).filter((deputado) => sample.has(deputado.externalIdDeputado));
  const deputadoIds = new Set(deputados.map((deputado) => deputado.deputadoId));

  const computaveis =
    await repository.loadExternalIdProposicoesComputaveis(MATCHER_PROPOSICOES);
  const votacoes =
    await repository.loadVotacoesReferenciaWithVotos(MATCHER_PROPOSICOES);
  const usoCota =
    (await repository.loadUsoCota?.([...deputadoIds])) ?? new Map();

  write('matcher.json', {
    externalIdProposicoes: MATCHER_PROPOSICOES,
    externalIdProposicoesComputaveis: [...computaveis],
    votacoesReferencia: votacoes.map((votacao) => ({
      ...votacao,
      votosByDeputado: Object.fromEntries(
        [...votacao.votosByDeputado].filter(([deputadoId]) =>
          deputadoIds.has(deputadoId),
        ),
      ),
    })),
    deputados,
    usoCota: Object.fromEntries(usoCota),
  });
}

// The Câmara API fails intermittently on discursos; this pass only fills the
// years that are still missing, so it can be repeated without redoing the rest.
async function retryMissingDiscursos(service: DeputadosService): Promise<void> {
  for (const id of SAMPLE_DEPUTADOS) {
    const perfil = JSON.parse(
      readFileSync(resolve(OUTPUT_DIR, `deputados/${id}/perfil.json`), 'utf8'),
    ) as { validYearRange: { startYear: number; endYear: number } | null };
    const range = perfil.validYearRange ?? { startYear: 1, endYear: 0 };
    for (let year = range.startYear; year <= range.endYear; year++) {
      const path = `deputados/${id}/discursos-${year}.json`;
      if (existsSync(resolve(OUTPUT_DIR, path))) continue;
      for (let attempt = 1; attempt <= 3; attempt++) {
        const discursos = await tryLoad(() => service.discursos(id, year));
        if (discursos) {
          write(path, discursos);
          break;
        }
        await new Promise((done) => setTimeout(done, 2_000 * attempt));
      }
      console.log(id, year, existsSync(resolve(OUTPUT_DIR, path)) ? 'ok' : 'falhou');
    }
  }
}

async function main(): Promise<void> {
  const retryOnly = process.argv.includes('--retry-discursos');
  if (!retryOnly) rmSync(OUTPUT_DIR, { recursive: true, force: true });
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  if (retryOnly) {
    await retryMissingDiscursos(app.get(DeputadosService));
    await app.close();
    return;
  }

  try {
    await exportDeputados(
      app.get(DeputadosService),
      app.get(ComparativoDeputadosService),
    );
    write('cota/legislatura.json', await app.get(CotaService).legislatura());
    const proposicoes = await exportProposicoes(
      app.get(ProposicoesService),
      app.get<DrizzleDatabase>(DATABASE),
    );
    await exportMatcher(app.get<MatcherRepository>(MATCHER_REPOSITORY));

    write('manifest.json', {
      generatedAt: new Date().toISOString(),
      deputados: SAMPLE_DEPUTADOS,
      proposicoes,
      matcherProposicoes: MATCHER_PROPOSICOES,
    });
  } finally {
    await app.close();
  }
}

void main();

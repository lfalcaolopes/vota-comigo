import {
  type MatcherDeputadoDetalhe,
  type MatcherExecucaoRequest,
  type MatcherExecucaoResumo,
  type MatcherResultado,
  type PosicaoMatcher,
  POSICOES_COMPUTAVEIS,
  type UsoCotaResumo,
  type VotoCategoria,
} from "@vota-comigo/shared-types";

import { ApiError, NotFoundError } from "@/shared/lib/api-errors";

import { loadArchiveJson } from "../loader";
import { toMatcherDeputadoDetalhe } from "./mappers/compatibilidade-detalhe.mapper";
import { toMatcherResultado } from "./mappers/compatibilidade-resumida.mapper";
import { computeCompatibilidadeDetalhe } from "./rules/compatibilidade-detalhe";
import { computeCompatibilidadeResumida } from "./rules/compatibilidade-resumida";
import { filtrarPorAtividade } from "./rules/filtro-atividade";
import { passesFiltroConcordancia } from "./rules/filtro-concordancia";
import {
  filtrarPorAmostraPequena,
  filtrarPorPartido,
  filtrarPorSexo,
} from "./rules/filtro-recorte";
import { validateExecucao } from "./rules/matcher-execucao-validation";
import type { Pagination } from "./rules/pagination";
import { sortRanking, sortRankingByUsoCota } from "./rules/ranking";
import type {
  DeputadoCompatibilidadeInput,
  PosicaoComputavel,
  PosicaoComputavelValue,
} from "./types/compatibilidade.types";

type VotacaoReferenciaSnapshot = Omit<
  PosicaoComputavel,
  "posicao" | "votosByDeputado"
> & { votosByDeputado: Record<string, VotoCategoria> };

type MatcherSnapshot = {
  externalIdProposicoesComputaveis: number[];
  votacoesReferencia: VotacaoReferenciaSnapshot[];
  deputados: DeputadoCompatibilidadeInput[];
  usoCota: Record<string, UsoCotaResumo>;
};

type PosicaoComputavelMatcher = PosicaoMatcher & {
  posicao: PosicaoComputavelValue;
};

const USO_COTA_INDISPONIVEL: UsoCotaResumo = {
  status: "indisponivel",
  legislatura: null,
  motivo: "fonte-incompleta",
};

const loadSnapshot = () => loadArchiveJson<MatcherSnapshot>("matcher.json");

function isComputavel(
  posicao: PosicaoMatcher,
): posicao is PosicaoComputavelMatcher {
  return (POSICOES_COMPUTAVEIS as readonly string[]).includes(posicao.posicao);
}

function deputadosByEscopo(
  snapshot: MatcherSnapshot,
  request: MatcherExecucaoRequest,
): DeputadoCompatibilidadeInput[] {
  return request.escopo === "nacional"
    ? snapshot.deputados
    : snapshot.deputados.filter(
        (deputado) => deputado.siglaUf === request.siglaUf,
      );
}

function prepareExecucao(
  snapshot: MatcherSnapshot,
  request: MatcherExecucaoRequest,
): { resumo: MatcherExecucaoResumo; posicoes: PosicaoComputavel[] } {
  const validation = validateExecucao({
    siglaUf: request.siglaUf,
    posicoes: request.posicoes,
    externalIdProposicoesFiltroConcordancia:
      request.externalIdProposicoesFiltroConcordancia,
    externalIdProposicoesComputaveis: new Set(
      snapshot.externalIdProposicoesComputaveis,
    ),
  });
  if (!validation.ok) throw new ApiError(validation.error, 400);

  const referenciaByProposicao = new Map(
    snapshot.votacoesReferencia.map((item) => [
      item.externalIdProposicao,
      item,
    ]),
  );
  const posicoes = request.posicoes.filter(isComputavel).flatMap((posicao) => {
    const referencia = referenciaByProposicao.get(posicao.externalIdProposicao);
    if (referencia === undefined) return [];
    return [
      {
        ...referencia,
        posicao: posicao.posicao,
        votosByDeputado: new Map(Object.entries(referencia.votosByDeputado)),
      },
    ];
  });

  return { resumo: validation.resumo, posicoes };
}

export async function executeMatcher(
  request: MatcherExecucaoRequest,
  pagination: Pagination,
): Promise<MatcherResultado> {
  const snapshot = await loadSnapshot();
  const { resumo, posicoes } = prepareExecucao(snapshot, request);
  const deputados = deputadosByEscopo(snapshot, request);

  const marcadas = new Set(request.externalIdProposicoesFiltroConcordancia);
  const posicoesMarcadas = posicoes.filter((posicao) =>
    marcadas.has(posicao.externalIdProposicao),
  );
  const deputadosConcordantes = deputados.filter((deputado) =>
    passesFiltroConcordancia(deputado, posicoesMarcadas),
  );

  const resultado = computeCompatibilidadeResumida({
    posicoes,
    deputados: deputadosConcordantes,
    totalPosicoesComputaveis: resumo.totalPosicoesComputaveis,
  });
  const deputadoIdByExternalId = new Map(
    deputadosConcordantes.map((deputado) => [
      deputado.externalIdDeputado,
      deputado.deputadoId,
    ]),
  );
  const resultadoComUsoCota = resultado.deputados.map((deputado) => {
    const deputadoId = deputadoIdByExternalId.get(deputado.externalIdDeputado);
    return {
      ...deputado,
      usoCota:
        (deputadoId === undefined ? undefined : snapshot.usoCota[deputadoId]) ??
        USO_COTA_INDISPONIVEL,
    };
  });

  const elegiveis = filtrarPorAmostraPequena(
    filtrarPorSexo(
      filtrarPorPartido(
        filtrarPorAtividade(resultadoComUsoCota, request.apenasEmAtividade),
        request.partidos,
      ),
      request.sexo,
    ),
    request.ocultarAmostraPequena,
  );
  const siglaUfPrioritaria =
    request.escopo === "nacional" ? request.siglaUf : undefined;
  const ordenados =
    request.sort === "menor-uso-cota"
      ? sortRankingByUsoCota(elegiveis, siglaUfPrioritaria)
      : sortRanking(elegiveis, siglaUfPrioritaria);

  return toMatcherResultado(
    resumo,
    request.escopo,
    resultado,
    ordenados.slice(pagination.offset, pagination.offset + pagination.limit),
    { ...pagination, total: ordenados.length },
  );
}

export async function detailMatcher(
  externalIdDeputado: number,
  request: MatcherExecucaoRequest,
): Promise<MatcherDeputadoDetalhe> {
  const snapshot = await loadSnapshot();
  const { resumo, posicoes } = prepareExecucao(snapshot, request);
  const deputado = deputadosByEscopo(snapshot, request).find(
    (item) => item.externalIdDeputado === externalIdDeputado,
  );
  if (deputado === undefined)
    throw new NotFoundError("deputado nao encontrado");

  const detalhe = computeCompatibilidadeDetalhe({
    posicoes,
    deputado,
    totalPosicoesComputaveis: resumo.totalPosicoesComputaveis,
  });
  detalhe.usoCota =
    snapshot.usoCota[deputado.deputadoId] ?? USO_COTA_INDISPONIVEL;

  return toMatcherDeputadoDetalhe(resumo, detalhe);
}

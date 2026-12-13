import type {
  FeedOrdenacao,
  ProposicoesFeedResponse,
  ProposicaoDetalhe,
  TemasDisponiveisResponse,
} from "@vota-comigo/shared-types";

import { apiGet } from "@/shared/lib/api-client";

// The archive answers the matcher demo from a fixed set of proposições.
export type FeedCollection = "matcher";

function collectionParam(collection: FeedCollection | undefined): string {
  return collection === undefined ? "" : `&collection=${collection}`;
}

export function feed(
  limit = 20,
  offset = 0,
  ordenacao: FeedOrdenacao = "mais-votadas",
  tema?: number,
  q?: string,
  init?: RequestInit,
  collection?: FeedCollection,
): Promise<ProposicoesFeedResponse> {
  const temaParam = tema !== undefined ? `&tema=${tema}` : "";
  const qParam = q !== undefined ? `&q=${encodeURIComponent(q)}` : "";
  return apiGet<ProposicoesFeedResponse>(
    `/proposicoes/feed?limit=${limit}&offset=${offset}&ordenacao=${ordenacao}${temaParam}${qParam}${collectionParam(collection)}`,
    init,
  );
}

export function temasDisponiveis(
  collection?: FeedCollection,
): Promise<TemasDisponiveisResponse> {
  return apiGet<TemasDisponiveisResponse>(
    `/proposicoes/feed/temas?${collectionParam(collection).slice(1)}`,
  );
}

export function detalhe(
  externalIdProposicao: number,
): Promise<ProposicaoDetalhe> {
  return apiGet<ProposicaoDetalhe>(`/proposicoes/${externalIdProposicao}`);
}

import type {
  ProposicaoCard,
  ProposicaoDetalhe,
  ProposicoesFeedResponse,
  TemasDisponiveisResponse,
} from "@vota-comigo/shared-types";

import { type FeedSnapshot, paginate, readPagination } from "./feed-snapshot";
import { loadArchiveJson } from "./loader";
import { matcherProposicoes } from "./manifest";
import {
  type Citation,
  normalizeText,
  toSearchPlan,
} from "./proposicoes-search";

type SearchEntry = {
  siglaTipo: string | null;
  numero: number | null;
  ano: number | null;
  texto: string;
};

type ProposicoesFeedSnapshot = FeedSnapshot<ProposicaoCard> & {
  membership: { tema: Record<string, number[]> };
  search: Record<string, SearchEntry>;
};

// The original search fell back to these lexical rules whenever the semantic
// (embedding) search was unavailable; the archive has no embedding service.
function matchesCitation(entry: SearchEntry, citation: Citation): boolean {
  return (
    entry.numero === Number(citation.numero) &&
    (citation.siglaTipo === undefined ||
      normalizeText(entry.siglaTipo ?? "") === citation.siglaTipo) &&
    (citation.ano === undefined || entry.ano === Number(citation.ano))
  );
}

function matchesToken(entry: SearchEntry, texto: string, token: string) {
  return (
    texto.includes(token) ||
    normalizeText(entry.siglaTipo ?? "") === token ||
    String(entry.numero) === token ||
    String(entry.ano) === token
  );
}

function searchFilter(
  snapshot: ProposicoesFeedSnapshot,
  query: string,
): ((id: number) => boolean) | null {
  const plan = toSearchPlan(query);
  if (plan === null) return null;

  const textos = new Map<number, string>();
  return (id) => {
    const entry = snapshot.search[id];
    if (entry === undefined) return false;
    if (plan.kind === "citation") return matchesCitation(entry, plan.citation);
    if (plan.kind !== "tokens") return false;

    let texto = textos.get(id);
    if (texto === undefined) {
      texto = normalizeText(entry.texto);
      textos.set(id, texto);
    }
    return plan.tokens.every((token) => matchesToken(entry, texto, token));
  };
}

export async function proposicoesFeed(
  params: URLSearchParams,
): Promise<ProposicoesFeedResponse> {
  const snapshot = await loadArchiveJson<ProposicoesFeedSnapshot>(
    "proposicoes/feed.json",
  );
  const byId = new Map(
    snapshot.items.map((item) => [item.externalIdProposicao, item]),
  );

  const ordenacao =
    params.get("ordenacao") === "mais-recentes"
      ? "mais-recentes"
      : "mais-votadas";
  const tema = params.get("tema");
  const temaIds =
    tema === null ? null : new Set(snapshot.membership.tema[tema]);
  const collection =
    params.get("collection") === "matcher"
      ? new Set(await matcherProposicoes())
      : null;
  const search = searchFilter(snapshot, params.get("q") ?? "");

  const ordered = snapshot.order[ordenacao]
    .filter((id) => temaIds === null || temaIds.has(id))
    .filter((id) => collection === null || collection.has(id))
    .filter((id) => search === null || search(id))
    .map((id) => byId.get(id))
    .filter((item): item is ProposicaoCard => item !== undefined);

  return paginate(ordered, readPagination(params));
}

export async function temasDisponiveis(
  params: URLSearchParams,
): Promise<TemasDisponiveisResponse> {
  const temas = await loadArchiveJson<TemasDisponiveisResponse>(
    "proposicoes/temas.json",
  );
  if (params.get("collection") !== "matcher") return temas;

  const [snapshot, ids] = await Promise.all([
    loadArchiveJson<ProposicoesFeedSnapshot>("proposicoes/feed.json"),
    matcherProposicoes(),
  ]);
  return {
    items: temas.items.filter(({ externalCodTema }) =>
      (snapshot.membership.tema[externalCodTema] ?? []).some((id) =>
        ids.includes(id),
      ),
    ),
  };
}

export function proposicaoDetalhe(
  externalIdProposicao: string,
): Promise<ProposicaoDetalhe> {
  return loadArchiveJson<ProposicaoDetalhe>(
    `proposicoes/${externalIdProposicao}.json`,
  );
}

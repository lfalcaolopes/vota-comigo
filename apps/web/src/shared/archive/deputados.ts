import type {
  ComparativoDeputado,
  ComparativoDeputadosResponse,
  DeputadoCard,
  DeputadosDiscoveryResponse,
  DeputadosFeedResponse,
  PartidosDisponiveisResponse,
  UfsDisponiveisResponse,
} from "@vota-comigo/shared-types";

import { ApiError } from "@/shared/lib/api-errors";

import {
  type FeedSnapshot,
  idsMatchingAny,
  normalizeSearchText,
  paginate,
  readPagination,
} from "./feed-snapshot";
import { loadArchiveJson } from "./loader";

type DeputadosFeedSnapshot = FeedSnapshot<DeputadoCard> & {
  membership: {
    emAtividade: number[];
    uf: Record<string, number[]>;
    partido: Record<string, number[]>;
    sexo: Record<string, number[]>;
    faixaEtaria: Record<string, number[]>;
  };
};

const loadFeed = () =>
  loadArchiveJson<DeputadosFeedSnapshot>("deputados/feed.json");

export async function deputadosFeed(
  params: URLSearchParams,
): Promise<DeputadosFeedResponse> {
  const snapshot = await loadFeed();
  const byId = new Map(
    snapshot.items.map((item) => [item.externalIdDeputado, item]),
  );
  const filters: Set<number>[] = [];

  if (params.get("emAtividade") === "true") {
    filters.push(new Set(snapshot.membership.emAtividade));
  }
  const ufs = params.getAll("uf").map((uf) => uf.trim().toUpperCase());
  if (ufs.length > 0) filters.push(idsMatchingAny(snapshot.membership.uf, ufs));
  const partidos = params.getAll("partido").map((partido) => partido.trim());
  if (partidos.length > 0) {
    filters.push(
      idsMatchingAny(
        snapshot.membership.partido,
        partidos,
        normalizeSearchText,
      ),
    );
  }
  const sexo = params.get("sexo");
  if (sexo !== null)
    filters.push(idsMatchingAny(snapshot.membership.sexo, [sexo]));
  const faixas = params.getAll("faixaEtaria");
  if (faixas.length > 0) {
    filters.push(idsMatchingAny(snapshot.membership.faixaEtaria, faixas));
  }

  const query = normalizeSearchText((params.get("q") ?? "").trim());
  const sort =
    params.get("sort") === "menor-uso-cota" ? "menor-uso-cota" : "nome";

  const ordered = snapshot.order[sort]
    .filter((id) => filters.every((filter) => filter.has(id)))
    .map((id) => byId.get(id))
    .filter((item): item is DeputadoCard => item !== undefined)
    .filter(
      (item) =>
        query.length === 0 ||
        normalizeSearchText(item.nomePublico ?? "").includes(query) ||
        normalizeSearchText(item.nomeCivil ?? "").includes(query),
    );

  return paginate(ordered, readPagination(params));
}

export async function ufsDisponiveis(): Promise<UfsDisponiveisResponse> {
  const { items } = await loadFeed();
  const siglas = new Set(items.flatMap((item) => item.siglaUf ?? []));
  return { items: [...siglas].sort().map((siglaUf) => ({ siglaUf })) };
}

export async function partidosDisponiveis(
  params: URLSearchParams,
): Promise<PartidosDisponiveisResponse> {
  const { items } = await loadFeed();
  const uf = params.get("uf")?.trim().toUpperCase();
  const siglas = new Set(
    items
      .filter((item) => uf === undefined || item.siglaUf === uf)
      .flatMap((item) => item.siglaPartido ?? []),
  );
  return {
    items: [...siglas].sort().map((siglaPartido) => ({ siglaPartido })),
  };
}

export function discovery(): Promise<DeputadosDiscoveryResponse> {
  return loadArchiveJson<DeputadosDiscoveryResponse>(
    "deputados/discovery.json",
  );
}

export function deputadoResource(
  externalIdDeputado: string,
  resource: string | undefined,
  params: URLSearchParams,
): Promise<unknown> {
  const base = `deputados/${externalIdDeputado}`;
  if (resource === undefined) return loadArchiveJson(`${base}/perfil.json`);

  const year = params.get("year");
  if (year === null) return loadArchiveJson(`${base}/${resource}.json`);
  return loadArchiveJson(`${base}/${resource}-${year}.json`);
}

export async function comparativo(
  params: URLSearchParams,
): Promise<ComparativoDeputadosResponse> {
  const ids = [
    ...new Set(
      (params.get("ids") ?? "")
        .split(",")
        .map((id) => Number(id.trim()))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  if (ids.length < 2 || ids.length > 3) {
    throw new ApiError("ids inválidos", 400);
  }

  const items = await Promise.all(
    ids.map((id) =>
      loadArchiveJson<ComparativoDeputado>(`deputados/${id}/comparativo.json`),
    ),
  );
  const legislaturas = new Set(
    items.flatMap((item) =>
      item.janela.status === "disponivel" ? [item.janela.legislatura] : [],
    ),
  );
  return { janelasCoincidem: legislaturas.size <= 1, items };
}

import { matcherExecucaoRequestSchema } from "@vota-comigo/shared-types";

import { ApiError, NotFoundError } from "@/shared/lib/api-errors";

import {
  comparativo,
  deputadoResource,
  deputadosFeed,
  discovery,
  partidosDisponiveis,
  ufsDisponiveis,
} from "./deputados";
import { loadArchiveJson } from "./loader";
import { detailMatcher, executeMatcher } from "./matcher/matcher-service";
import { normalizePagination } from "./matcher/rules/pagination";
import {
  proposicaoDetalhe,
  proposicoesFeed,
  temasDisponiveis,
} from "./proposicoes";

export { isDeputadoArquivado, loadManifest } from "./manifest";

function parse(path: string): { segments: string[]; params: URLSearchParams } {
  const url = new URL(path, "http://archive.local");
  return {
    segments: url.pathname.split("/").filter(Boolean),
    params: url.searchParams,
  };
}

const DEPUTADO_RESOURCES = new Set([
  "ceap",
  "orgaos",
  "proposicoes-assinadas",
  "discursos",
]);

export function resolveArchiveGet(path: string): Promise<unknown> {
  const { segments, params } = parse(path);
  const [root, first, second] = segments;

  if (root === "cota" && first === "legislatura") {
    return loadArchiveJson("cota/legislatura.json");
  }
  if (root === "comparativo-deputados") return comparativo(params);

  if (root === "deputados") {
    if (first === "discovery") return discovery();
    if (first === "feed" && second === undefined) return deputadosFeed(params);
    if (first === "feed" && second === "ufs") return ufsDisponiveis();
    if (first === "feed" && second === "partidos") {
      return partidosDisponiveis(params);
    }
    if (first !== undefined && /^\d+$/.test(first)) {
      if (second === undefined || DEPUTADO_RESOURCES.has(second)) {
        return deputadoResource(first, second, params);
      }
    }
  }

  if (root === "proposicoes") {
    if (first === "feed" && second === undefined)
      return proposicoesFeed(params);
    if (first === "feed" && second === "temas") return temasDisponiveis(params);
    if (first !== undefined && /^\d+$/.test(first) && second === undefined) {
      return proposicaoDetalhe(first);
    }
  }

  return Promise.reject(new NotFoundError());
}

export async function resolveArchivePost(
  path: string,
  body: unknown,
): Promise<unknown> {
  const { segments, params } = parse(path);
  const [root, first, second] = segments;

  // Usage analytics stopped with the archive; the client fires and forgets.
  if (root === "analytics") return {};

  if (root === "matcher") {
    const request = matcherExecucaoRequestSchema.safeParse(body);
    if (!request.success) throw new ApiError("payload invalido", 400);

    if (first === undefined) {
      const limit = params.get("limit");
      const offset = params.get("offset");
      return executeMatcher(
        request.data,
        normalizePagination(
          limit === null ? undefined : Number(limit),
          offset === null ? undefined : Number(offset),
        ),
      );
    }
    if (first === "deputados" && second !== undefined && /^\d+$/.test(second)) {
      return detailMatcher(Number(second), request.data);
    }
  }

  throw new NotFoundError();
}

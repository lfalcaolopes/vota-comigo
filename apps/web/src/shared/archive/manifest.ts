import { loadArchiveJson } from "./loader";

export type ArchiveManifest = {
  generatedAt: string;
  deputados: number[];
  proposicoes: number[];
  matcherProposicoes: number[];
};

export function loadManifest(): Promise<ArchiveManifest> {
  return loadArchiveJson<ArchiveManifest>("manifest.json");
}

export async function matcherProposicoes(): Promise<number[]> {
  return (await loadManifest()).matcherProposicoes;
}

export async function isDeputadoArquivado(
  externalIdDeputado: number,
): Promise<boolean> {
  return (await loadManifest()).deputados.includes(externalIdDeputado);
}

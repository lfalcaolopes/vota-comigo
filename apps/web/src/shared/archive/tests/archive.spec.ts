import type {
  ComparativoDeputadosResponse,
  DeputadoCard,
  DeputadosFeedResponse,
  ProposicaoCard,
  ProposicoesFeedResponse,
} from "@vota-comigo/shared-types";
import { describe, expect, it, vi } from "vitest";

import { ApiError, NotFoundError } from "@/shared/lib/api-errors";

const fixtures: Record<string, unknown> = {};

vi.mock("../loader", () => ({
  loadArchiveJson: (path: string) =>
    path in fixtures
      ? Promise.resolve(fixtures[path])
      : Promise.reject(new NotFoundError()),
}));

import { resolveArchiveGet, resolveArchivePost } from "..";

function deputado(
  externalIdDeputado: number,
  nomePublico: string,
  siglaUf: string,
  siglaPartido: string,
): DeputadoCard {
  return {
    externalIdDeputado,
    nomePublico,
    nomeCivil: null,
    siglaPartido,
    siglaUf,
    urlFoto: null,
    emAtividade: true,
    usoCota: {
      status: "indisponivel",
      legislatura: null,
      motivo: "fonte-incompleta",
    },
  } as DeputadoCard;
}

function proposicao(
  externalIdProposicao: number,
  siglaTipo: string,
  numero: number,
  ano: number,
): ProposicaoCard {
  return {
    externalIdProposicao,
    siglaTipo,
    numero,
    ano,
    ementa: null,
    resumoIaDisponivel: false,
    resumoIaCard: null,
    dataApresentacao: null,
    volumeVotacoesPlenario: 1,
    dataUltimaVotacao: null,
  };
}

Object.assign(fixtures, {
  "manifest.json": {
    generatedAt: "2026-12-05T00:00:00.000Z",
    deputados: [1, 2, 3],
    proposicoes: [10, 20, 30],
    matcherProposicoes: [10, 30],
  },
  "deputados/feed.json": {
    items: [
      deputado(1, "Ana Lúcia", "SP", "PT"),
      deputado(2, "Bruno Lima", "RJ", "PL"),
      deputado(3, "Carla Souza", "SP", "PL"),
    ],
    order: { nome: [1, 2, 3], "menor-uso-cota": [3, 1, 2] },
    membership: {
      emAtividade: [1, 3],
      uf: { SP: [1, 3], RJ: [2] },
      partido: { PT: [1], PL: [2, 3] },
      sexo: { F: [1, 3], M: [2] },
      faixaEtaria: { "40-49": [1], "50-59": [2, 3] },
    },
  },
  "proposicoes/feed.json": {
    items: [
      proposicao(10, "PEC", 6, 2019),
      proposicao(20, "PL", 490, 2007),
      proposicao(30, "PL", 1087, 2025),
    ],
    order: { "mais-votadas": [10, 20, 30], "mais-recentes": [30, 10, 20] },
    membership: { tema: { "40": [10, 30], "50": [20] } },
    search: {
      "10": {
        siglaTipo: "PEC",
        numero: 6,
        ano: 2019,
        texto: "Reforma da Previdência",
      },
      "20": {
        siglaTipo: "PL",
        numero: 490,
        ano: 2007,
        texto: "Demarcação de terras indígenas",
      },
      "30": {
        siglaTipo: "PL",
        numero: 1087,
        ano: 2025,
        texto: "Imposto de renda até 5 mil",
      },
    },
  },
  "deputados/1/comparativo.json": {
    externalIdDeputado: 1,
    janela: { status: "disponivel", legislatura: 57 },
  },
  "deputados/2/comparativo.json": {
    externalIdDeputado: 2,
    janela: { status: "disponivel", legislatura: 57 },
  },
  "deputados/3/comparativo.json": {
    externalIdDeputado: 3,
    janela: { status: "disponivel", legislatura: 56 },
  },
  "deputados/1/discursos-2025.json": { items: ["discurso"] },
});

async function getIds(path: string): Promise<number[]> {
  const response = (await resolveArchiveGet(path)) as DeputadosFeedResponse;
  return response.items.map((item) => item.externalIdDeputado);
}

async function getProposicaoIds(path: string): Promise<number[]> {
  const response = (await resolveArchiveGet(path)) as ProposicoesFeedResponse;
  return response.items.map((item) => item.externalIdProposicao);
}

describe("archived deputados feed", () => {
  describe("when filters of different kinds are combined", () => {
    it("keeps only deputados that match every filter", async () => {
      // Act
      const ids = await getIds("/deputados/feed?uf=SP&partido=PL");

      // Assert
      expect(ids).toEqual([3]);
    });
  });

  describe("when a filter repeats with several values", () => {
    it("keeps deputados that match any of the values", async () => {
      // Act
      const ids = await getIds("/deputados/feed?uf=SP&uf=RJ&sexo=F");

      // Assert
      expect(ids).toEqual([1, 3]);
    });
  });

  describe("when searching by name", () => {
    it("ignores accents and case", async () => {
      // Act
      const ids = await getIds("/deputados/feed?q=LUCIA");

      // Assert
      expect(ids).toEqual([1]);
    });
  });

  describe("when sorting by quota use", () => {
    it("follows the order captured from the original API", async () => {
      // Act
      const ids = await getIds("/deputados/feed?sort=menor-uso-cota");

      // Assert
      expect(ids).toEqual([3, 1, 2]);
    });
  });

  describe("when paginating", () => {
    it("returns the requested slice with the total of the filtered list", async () => {
      // Act
      const response = (await resolveArchiveGet(
        "/deputados/feed?emAtividade=true&limit=1&offset=1",
      )) as DeputadosFeedResponse;

      // Assert
      expect(response.items.map((item) => item.externalIdDeputado)).toEqual([
        3,
      ]);
      expect(response.total).toBe(2);
    });
  });
});

describe("archived proposições feed", () => {
  describe("when the matcher asks for its collection", () => {
    it("offers only the demo proposições", async () => {
      // Act
      const ids = await getProposicaoIds(
        "/proposicoes/feed?ordenacao=mais-votadas&collection=matcher",
      );

      // Assert
      expect(ids).toEqual([10, 30]);
    });
  });

  describe("when searching by citation", () => {
    it("finds the proposição by type, number and year", async () => {
      // Act
      const ids = await getProposicaoIds("/proposicoes/feed?q=PL%20490%2F2007");

      // Assert
      expect(ids).toEqual([20]);
    });
  });

  describe("when searching by words", () => {
    it("requires every word to appear, ignoring accents", async () => {
      // Act
      const ids = await getProposicaoIds(
        "/proposicoes/feed?q=terras%20indigenas",
      );

      // Assert
      expect(ids).toEqual([20]);
    });
  });

  describe("when filtering by tema and ordering by date", () => {
    it("keeps the tema members in the requested order", async () => {
      // Act
      const ids = await getProposicaoIds(
        "/proposicoes/feed?ordenacao=mais-recentes&tema=40",
      );

      // Assert
      expect(ids).toEqual([30, 10]);
    });
  });
});

describe("archived comparativo", () => {
  describe("when the deputados share the same legislatura", () => {
    it("reports that the windows coincide", async () => {
      // Act
      const response = (await resolveArchiveGet(
        "/comparativo-deputados?ids=1,2",
      )) as ComparativoDeputadosResponse;

      // Assert
      expect(response.janelasCoincidem).toBe(true);
      expect(response.items.map((item) => item.externalIdDeputado)).toEqual([
        1, 2,
      ]);
    });
  });

  describe("when the deputados come from different legislaturas", () => {
    it("reports that the windows differ", async () => {
      // Act
      const response = (await resolveArchiveGet(
        "/comparativo-deputados?ids=1,3",
      )) as ComparativoDeputadosResponse;

      // Assert
      expect(response.janelasCoincidem).toBe(false);
    });
  });

  describe("when only one deputado is asked for", () => {
    it("rejects the request", async () => {
      // Act / Assert
      await expect(
        resolveArchiveGet("/comparativo-deputados?ids=1"),
      ).rejects.toBeInstanceOf(ApiError);
    });
  });
});

describe("archived deputado resources", () => {
  describe("when the year was captured", () => {
    it("returns the snapshot of that year", async () => {
      // Act
      const response = await resolveArchiveGet(
        "/deputados/1/discursos?year=2025",
      );

      // Assert
      expect(response).toEqual({ items: ["discurso"] });
    });
  });

  describe("when the deputado is outside the sample", () => {
    it("raises a NotFoundError", async () => {
      // Act / Assert
      await expect(resolveArchiveGet("/deputados/999")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });
});

describe("archived writes", () => {
  describe("when the matcher reports usage", () => {
    it("accepts the event without storing it", async () => {
      // Act
      const response = await resolveArchivePost("/analytics/matcher-start", {});

      // Assert
      expect(response).toEqual({});
    });
  });

  describe("when the matcher payload is invalid", () => {
    it("rejects it as a bad request", async () => {
      // Act / Assert
      await expect(
        resolveArchivePost("/matcher?limit=20&offset=0", { posicoes: "x" }),
      ).rejects.toMatchObject({ status: 400 });
    });
  });
});

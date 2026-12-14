import Link from "next/link";

import { ButtonLink } from "@/shared/ui";

import {
  describeVencedor,
  formatNomeCandidato,
  formatPercent,
  formatUrnas,
} from "../lib/apuracao-presentation";
import { toApuracaoDate } from "../lib/projecao-mini-chart";
import { findLiderContrario, projecaoSnapshots } from "../lib/projecao-history";
import { resultadoFinal } from "../lib/resultado-apuracao";
import { ProjecaoMiniChart } from "./projecao-mini-chart";

const RESULTADO_HREF = "/laboratorio/apuracao";
const PROJECAO_HISTORY_HREF = "/laboratorio/apuracao/historico";

export function ProjecaoDestaque() {
  const nomeA = formatNomeCandidato(resultadoFinal.candidatoA.nome);
  const nomeB = formatNomeCandidato(resultadoFinal.candidatoB.nome);
  const primeira = projecaoSnapshots[0];
  const liderContrario = findLiderContrario(
    projecaoSnapshots,
    "oficialShareA",
    resultadoFinal.shareA,
  );
  const perdedor = resultadoFinal.shareA >= 0.5 ? nomeB : nomeA;

  if (!primeira) return null;

  const primeiraProjecao = formatPercent(primeira.projecaoShareA);
  const final = formatPercent(resultadoFinal.shareA);
  const data = toApuracaoDate(primeira.tseUpdatedAt);

  return (
    <section
      aria-labelledby="projecao-destaque"
      className="scroll-mt-16 border-b border-border"
      id="apuracao"
    >
      <div className="mx-auto grid w-full min-w-0 max-w-5xl gap-8 px-4 py-14 md:py-20 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-6">
        <div className="grid min-w-0 content-start gap-5">
          <p className="text-sm font-[650] text-muted">
            <time dateTime={data.iso}>{data.label}</time>, segundo turno
          </p>
          <h2
            className="text-2xl leading-tight font-[700] tracking-[-0.015em] text-balance text-ink md:text-[2rem]"
            id="projecao-destaque"
          >
            Com {formatUrnas(primeira.urnasApuradas)} das urnas apuradas, a
            projeção já marcava {primeiraProjecao}
            {primeiraProjecao === final
              ? ", o mesmo número do resultado final."
              : `. O resultado final foi ${final}.`}
          </h2>
          <div className="grid gap-3 text-base leading-relaxed text-pretty text-muted">
            <p>
              Na noite da eleição, uma página experimental do site lia as
              parciais do TSE e estimava o resultado a partir de quanto cada
              candidato tinha ganhado ou perdido em relação ao 1º turno, em cada
              município.
            </p>
            {liderContrario ? (
              <p>
                No mesmo intervalo, a parcial oficial chegou a mostrar{" "}
                {perdedor} à frente, entre {formatUrnas(liderContrario.from)} e{" "}
                {formatUrnas(liderContrario.to)} das urnas.{" "}
                {describeVencedor(resultadoFinal.shareA, nomeA, nomeB)}.
              </p>
            ) : (
              <p>{describeVencedor(resultadoFinal.shareA, nomeA, nomeB)}.</p>
            )}
          </div>
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <ProjecaoMiniChart
            finalShareA={resultadoFinal.shareA}
            finalUrnasApuradas={resultadoFinal.urnasApuradas}
            liderContrario={liderContrario}
            nomeA={nomeA}
            nomeB={nomeB}
            snapshots={projecaoSnapshots}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 lg:content-start">
          <ButtonLink
            className="sm:w-auto"
            href={PROJECAO_HISTORY_HREF}
            variant="secondary"
          >
            Ver como a projeção evoluiu
          </ButtonLink>
          <Link
            className="inline-flex min-h-11 items-center text-sm font-[650] text-primary underline-offset-2 hover:underline"
            href={RESULTADO_HREF}
          >
            Resultado por estado
          </Link>
        </div>
      </div>
    </section>
  );
}

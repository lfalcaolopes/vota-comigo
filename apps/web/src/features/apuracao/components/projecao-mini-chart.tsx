import { formatPercent } from "../lib/apuracao-presentation";
import {
  buildProjecaoMiniChart,
  toPolylinePoints,
} from "../lib/projecao-mini-chart";
import type { ProjecaoSnapshot } from "../lib/projecao-history";

type ProjecaoMiniChartProps = {
  snapshots: ProjecaoSnapshot[];
  finalShareA: number;
  finalUrnasApuradas: number;
  liderContrario: { from: number; to: number } | null;
  nomeA: string;
  nomeB: string;
};

const LABEL = "absolute text-xs leading-none font-[650] whitespace-nowrap";

export function ProjecaoMiniChart({
  snapshots,
  finalShareA,
  finalUrnasApuradas,
  liderContrario,
  nomeA,
  nomeB,
}: ProjecaoMiniChartProps) {
  const { projecao, oficial, toY } = buildProjecaoMiniChart(
    snapshots,
    finalShareA,
    finalUrnasApuradas,
  );
  const finalY = toY(finalShareA);
  const metadeY = toY(0.5);
  const firstProjecao = projecao[0];
  const firstOficial = oficial[0];
  const lastProjecao = projecao[projecao.length - 1];

  return (
    <figure className="grid gap-3">
      <div
        aria-label={`Gráfico: ${nomeA} na projeção e na parcial oficial do TSE conforme as urnas eram apuradas. A projeção ficou perto de ${formatPercent(finalShareA)} durante toda a apuração; a parcial oficial começou acima, caiu abaixo de 50% e só se aproximou do resultado no fim.`}
        className="relative aspect-[5/4] w-full sm:aspect-[2/1]"
        role="img"
      >
        <div aria-hidden="true" className="absolute inset-0">
          {[0, 50, 100].map((x) => (
            <span
              className="absolute inset-y-0 w-px bg-border"
              key={x}
              style={{ left: `${x}%` }}
            />
          ))}

          {liderContrario ? (
            <span
              className="vc-landing-fade absolute bg-series-b/8"
              style={{
                left: `${liderContrario.from}%`,
                width: `${liderContrario.to - liderContrario.from}%`,
                top: `${metadeY}%`,
                bottom: 0,
              }}
            >
              <span className="absolute inset-x-0 bottom-2 text-center text-xs leading-tight font-[650] text-series-b">
                {nomeB.split(" ")[0]} à frente
                <span className="hidden sm:inline"> na parcial</span>
              </span>
            </span>
          ) : null}

          <span
            className="absolute inset-x-0 border-t border-dashed border-border-strong"
            style={{ top: `${metadeY}%` }}
          />
          <span
            className={`${LABEL} right-0 -translate-y-[calc(100%+0.375rem)] font-[500] text-muted`}
            style={{ top: `${metadeY}%` }}
          >
            50%
          </span>

          <span
            className="absolute inset-x-0 border-t border-ink"
            style={{ top: `${finalY}%` }}
          />
          <span
            className={`${LABEL} right-0 -translate-y-[calc(100%+0.5rem)] text-ink`}
            style={{ top: `${finalY}%` }}
          >
            Resultado final, {formatPercent(finalShareA)}
          </span>
        </div>

        <div aria-hidden="true" className="vc-landing-wipe absolute inset-0">
          <svg
            className="absolute inset-0 size-full overflow-visible"
            preserveAspectRatio="none"
            viewBox="0 0 100 100"
          >
            <polyline
              fill="none"
              points={toPolylinePoints(oficial)}
              stroke="var(--color-muted)"
              strokeLinejoin="round"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              fill="none"
              points={toPolylinePoints(projecao)}
              stroke="var(--color-series-a)"
              strokeLinejoin="round"
              strokeWidth={3}
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {firstProjecao ? (
            <span
              className="absolute size-2.5 -translate-1/2 rounded-full bg-series-a"
              style={{
                left: `${firstProjecao.x}%`,
                top: `${firstProjecao.y}%`,
              }}
            />
          ) : null}
          {lastProjecao ? (
            <span
              className="absolute size-2.5 -translate-1/2 rounded-full bg-series-a"
              style={{ left: `${lastProjecao.x}%`, top: `${lastProjecao.y}%` }}
            />
          ) : null}
        </div>

        <div aria-hidden="true" className="vc-landing-fade absolute inset-0">
          {firstProjecao ? (
            <span
              className={`${LABEL} -translate-y-[calc(100%+0.625rem)] text-series-a`}
              style={{
                left: `${firstProjecao.x}%`,
                top: `${firstProjecao.y}%`,
              }}
            >
              Projeção
            </span>
          ) : null}
          {firstOficial ? (
            <span
              className={`${LABEL} -translate-y-[calc(100%+0.5rem)] text-muted`}
              style={{ left: `${firstOficial.x}%`, top: `${firstOficial.y}%` }}
            >
              Parcial oficial
            </span>
          ) : null}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="relative h-4 text-xs leading-none text-muted tabular-nums"
      >
        <span className="absolute left-0">0%</span>
        <span className="absolute left-1/2 -translate-x-1/2">
          50% das urnas
        </span>
        <span className="absolute right-0">100%</span>
      </div>
    </figure>
  );
}

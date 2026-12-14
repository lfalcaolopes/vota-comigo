import type { ProjecaoSnapshot } from "./projecao-history";

export type ChartPoint = { x: number; y: number };

export type ProjecaoMiniChartGeometry = {
  projecao: ChartPoint[];
  oficial: ChartPoint[];
  toY: (share: number) => number;
};

const DOMAIN_STEP = 0.5;
const DOMAIN_PADDING = 0.25;

// Maps snapshots onto a 0–100 box: x is urnas apuradas, y is the share of
// candidato A in percentage points, inverted so higher shares sit higher.
export function buildProjecaoMiniChart(
  snapshots: ProjecaoSnapshot[],
  finalShareA: number,
  finalUrnasApuradas: number,
): ProjecaoMiniChartGeometry {
  const values = [
    ...snapshots.flatMap((snapshot) => [
      snapshot.projecaoShareA * 100,
      snapshot.oficialShareA * 100,
    ]),
    finalShareA * 100,
    50,
  ];
  const yMin =
    Math.floor((Math.min(...values) - DOMAIN_PADDING) / DOMAIN_STEP) *
    DOMAIN_STEP;
  const yMax =
    Math.ceil((Math.max(...values) + DOMAIN_PADDING) / DOMAIN_STEP) *
    DOMAIN_STEP;
  const toY = (share: number) => ((yMax - share * 100) / (yMax - yMin)) * 100;

  return {
    projecao: snapshots.map((snapshot) => ({
      x: snapshot.urnasApuradas,
      y: toY(snapshot.projecaoShareA),
    })),
    oficial: [
      ...snapshots.map((snapshot) => ({
        x: snapshot.urnasApuradas,
        y: toY(snapshot.oficialShareA),
      })),
      { x: finalUrnasApuradas, y: toY(finalShareA) },
    ],
    toY,
  };
}

export function toPolylinePoints(points: ChartPoint[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

export function toApuracaoDate(tseUpdatedAt: string): {
  iso: string;
  label: string;
} {
  const [day, month, year] = tseUpdatedAt.split(" ")[0].split("/").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return {
    iso: date.toISOString().slice(0, 10),
    label: date.toLocaleDateString("pt-BR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }),
  };
}

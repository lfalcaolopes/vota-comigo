import { describe, expect, it } from "vitest";

import {
  buildProjecaoMiniChart,
  toApuracaoDate,
} from "../lib/projecao-mini-chart";

const snapshots = [
  {
    urnasApuradas: 9.1,
    oficialShareA: 0.505,
    projecaoShareA: 0.518,
    tseUpdatedAt: "25/10/2026 19:36:39",
  },
  {
    urnasApuradas: 30.8,
    oficialShareA: 0.4956,
    projecaoShareA: 0.5132,
    tseUpdatedAt: "25/10/2026 20:08:58",
  },
];

describe("buildProjecaoMiniChart", () => {
  describe("when the parcial oficial dips below 50%", () => {
    it("keeps every point and the 50% line inside the chart box", () => {
      // Act
      const chart = buildProjecaoMiniChart(snapshots, 0.5177, 99.9);

      // Assert
      const ys = [...chart.projecao, ...chart.oficial].map((point) => point.y);
      expect(Math.min(...ys)).toBeGreaterThan(0);
      expect(Math.max(...ys)).toBeLessThan(100);
      expect(chart.toY(0.5)).toBeGreaterThan(0);
      expect(chart.toY(0.5)).toBeLessThan(100);
    });

    it("draws higher shares above lower ones", () => {
      // Act
      const chart = buildProjecaoMiniChart(snapshots, 0.5177, 99.9);

      // Assert
      expect(chart.toY(0.518)).toBeLessThan(chart.toY(0.5));
    });
  });

  describe("when the apuração ends", () => {
    it("closes the parcial oficial line at the final result", () => {
      // Act
      const chart = buildProjecaoMiniChart(snapshots, 0.5177, 99.9);

      // Assert
      expect(chart.oficial.at(-1)).toEqual({ x: 99.9, y: chart.toY(0.5177) });
      expect(chart.projecao).toHaveLength(snapshots.length);
    });
  });
});

describe("toApuracaoDate", () => {
  it("reads the TSE timestamp as a calendar date in Portuguese", () => {
    // Act
    const date = toApuracaoDate("25/10/2026 19:36:39");

    // Assert
    expect(date).toEqual({ iso: "2026-10-25", label: "25 de outubro de 2026" });
  });
});

import type { Metadata } from "next";

import { ProjecaoDestaque } from "@/features/apuracao";
import { LandingAcervo, LandingIntro } from "@/features/landing";

export const metadata: Metadata = {
  title: {
    absolute: "Quem Vota Comigo | Arquivo do projeto",
  },
  description:
    "O Quem Vota Comigo comparava as posições dos eleitores com os votos dos deputados federais nas eleições de 2026. Veja o site como era e a projeção feita na noite da apuração.",
};

export default function Home() {
  return (
    <main className="vc-bands min-h-screen w-full min-w-0 overflow-x-hidden bg-bg text-ink">
      <LandingIntro />
      <ProjecaoDestaque />
      <LandingAcervo />
    </main>
  );
}

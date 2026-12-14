import Link from "next/link";

import { ButtonLink } from "@/shared/ui";

import { OriginalSitePreview } from "./original-site-preview";

const ORIGINAL_HREF = "/versao-original";

type Fato = { termo: string; descricao: string };

const fatos: Fato[] = [
  { termo: "Feito para", descricao: "As eleições de 2026" },
  { termo: "Fontes", descricao: "Câmara dos Deputados e TSE" },
  { termo: "Em arquivo", descricao: "Desde dezembro de 2026" },
];

export function LandingIntro() {
  return (
    <section aria-labelledby="landing-intro" className="border-b border-border">
      <div className="mx-auto grid w-full min-w-0 max-w-5xl gap-12 px-4 pt-12 pb-14 md:pt-20 md:pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center lg:gap-14">
        <div className="grid min-w-0 gap-8">
          <div className="grid gap-5">
            <h1
              className="max-w-[18ch] text-[2.125rem] leading-[1.06] font-[730] tracking-[-0.03em] text-balance text-ink md:text-[3.25rem]"
              id="landing-intro"
            >
              Este site comparava o que você pensa com o que os deputados
              votaram.
            </h1>
            <p className="max-w-[54ch] text-lg leading-normal text-pretty text-muted">
              O Quem Vota Comigo foi feito para as eleições de 2026, com os
              dados abertos da Câmara. Agora fica no ar como registro: o site do
              jeito que era durante a campanha e o experimento que projetou o
              resultado na noite da apuração.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <ButtonLink
              className="sm:w-auto"
              href={ORIGINAL_HREF}
              variant="primary"
            >
              Abrir o site como era
            </ButtonLink>
            <ButtonLink
              className="sm:w-auto"
              href="#apuracao"
              variant="secondary"
            >
              Ver a noite da apuração
            </ButtonLink>
          </div>

          <dl className="grid gap-x-8 gap-y-3 border-t border-border pt-5 text-sm sm:grid-cols-3">
            {fatos.map((fato) => (
              <div className="grid content-start gap-0.5" key={fato.termo}>
                <dt className="text-subtle">{fato.termo}</dt>
                <dd className="font-[650] text-ink">{fato.descricao}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Link
          aria-label="Abrir a página inicial original"
          className="group grid min-w-0 gap-3 rounded-lg no-underline"
          href={ORIGINAL_HREF}
        >
          <div className="overflow-hidden rounded-lg border border-border-strong bg-bg transition-[border-color,translate] duration-300 ease-standard group-hover:-translate-y-0.5 group-hover:border-ink motion-reduce:group-hover:translate-y-0">
            <div
              aria-hidden="true"
              className="flex items-center gap-1.5 border-b border-border bg-surface-muted px-3 py-2"
            >
              <span className="size-2 rounded-full bg-border-strong" />
              <span className="size-2 rounded-full bg-border-strong" />
              <span className="size-2 rounded-full bg-border-strong" />
              <span className="ml-2 truncate rounded-sm bg-bg px-2 py-0.5 text-[0.6875rem] leading-tight text-muted">
                /versao-original
              </span>
            </div>
            <OriginalSitePreview src={ORIGINAL_HREF} />
          </div>
          <p className="flex items-center justify-between gap-3 text-sm text-muted">
            <span>A página inicial da campanha, sem alterações</span>
            <span
              aria-hidden="true"
              className="font-[650] text-ink transition-transform duration-300 ease-standard group-hover:translate-x-0.5"
            >
              →
            </span>
          </p>
        </Link>
      </div>
    </section>
  );
}

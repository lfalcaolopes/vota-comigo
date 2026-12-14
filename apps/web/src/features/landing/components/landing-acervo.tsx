import Link from "next/link";

type Entrada = {
  href: string;
  titulo: string;
  descricao: string;
};

const entradas: Entrada[] = [
  {
    href: "/matcher",
    titulo: "Comparação",
    descricao:
      "Diga como votaria em algumas propostas e veja quais deputados votaram parecido. Funciona com um conjunto fixo de propostas.",
  },
  {
    href: "/proposicoes",
    titulo: "Propostas",
    descricao:
      "As propostas que a Câmara votou, com o resultado e o link para a fonte oficial.",
  },
  {
    href: "/deputados",
    titulo: "Deputados",
    descricao:
      "Votos, discursos, comissões e uso da cota de cada deputado. No arquivo, uma amostra de deputados tem perfil.",
  },
  {
    href: "/metodologia",
    titulo: "Metodologia",
    descricao:
      "Como a concordância é calculada e que votações entram na conta.",
  },
];

export function LandingAcervo() {
  return (
    <section
      aria-labelledby="landing-acervo"
      className="border-b border-border"
    >
      <div className="mx-auto grid w-full min-w-0 max-w-5xl gap-10 px-4 py-14 md:py-20">
        <div className="grid max-w-[60ch] gap-3">
          <h2
            className="text-2xl leading-tight font-[700] tracking-[-0.015em] text-balance text-ink md:text-[1.75rem]"
            id="landing-acervo"
          >
            O que continua no ar
          </h2>
          <p className="text-base leading-relaxed text-pretty text-muted">
            As ferramentas do site original seguem abertas, com os textos da
            época e uma amostra dos dados.
          </p>
        </div>

        <ul className="grid border-t border-border md:grid-cols-2">
          {entradas.map((entrada, index) => (
            <li
              className={`border-b border-border ${index % 2 === 0 ? "md:border-r md:pr-8" : "md:pl-8"}`}
              key={entrada.href}
            >
              <Link
                className="group grid gap-1.5 py-5 no-underline"
                href={entrada.href}
              >
                <span className="flex items-center justify-between gap-3 text-lg leading-snug font-[680] text-ink">
                  {entrada.titulo}
                  <span
                    aria-hidden="true"
                    className="text-muted transition-[color,translate] duration-300 ease-standard group-hover:translate-x-0.5 group-hover:text-primary"
                  >
                    →
                  </span>
                </span>
                <span className="max-w-[48ch] text-sm leading-normal text-muted">
                  {entrada.descricao}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

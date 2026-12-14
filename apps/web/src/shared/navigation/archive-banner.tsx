"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function ArchiveBanner() {
  const pathname = usePathname();
  // The archive landing at "/" already explains all of this.
  if (pathname === "/") return null;

  return (
    <aside
      aria-label="Arquivo do projeto"
      className="border-b border-border bg-primary-soft text-ink"
    >
      <p className="mx-auto max-w-5xl px-4 py-2 text-sm leading-normal text-pretty">
        <strong className="font-[650]">
          Site em arquivo desde dezembro de 2026.
        </strong>{" "}
        Alguns perfis de deputados não estão disponíveis.{" "}
        <Link
          className="font-[650] whitespace-nowrap underline underline-offset-2 hover:text-primary-hover"
          href="/"
        >
          O que mudou
        </Link>
      </p>
    </aside>
  );
}

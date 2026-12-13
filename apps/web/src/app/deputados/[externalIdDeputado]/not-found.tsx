import { ButtonLink, EmptyState } from "@/shared/ui";

export default function DeputadoNotFound() {
  return (
    <main className="min-h-screen w-full min-w-0 overflow-x-hidden bg-bg text-ink">
      <div className="mx-auto grid w-full min-w-0 max-w-200 gap-8 px-4 pt-8 pb-16 md:pt-12">
        <EmptyState
          action={
            <ButtonLink href="/deputados">Ver deputados da amostra</ButtonLink>
          }
          body="Esta versão de demonstração reúne uma amostra de deputados, e este perfil não faz parte dela."
          title="Deputado fora da demonstração"
        />
      </div>
    </main>
  );
}

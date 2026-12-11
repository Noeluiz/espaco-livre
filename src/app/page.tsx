export default function Home() {
  return (
    <main className="mx-auto grid min-h-svh w-full max-w-7xl items-center gap-10 px-6 py-12 sm:gap-14 sm:px-10 lg:grid-cols-2 lg:gap-16 lg:px-16 lg:py-20">
      <div className="max-w-xl">
        <p className="mb-5 flex items-center gap-2.5 text-sm font-medium text-[#39594e]">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-[#58806e]"
          />
          Projeto em desenvolvimento
        </p>
        <h1 className="font-display text-[clamp(2.75rem,10vw,6.5rem)] leading-none tracking-[-0.07em] text-[#183c31] lg:text-[clamp(4rem,7.4vw,6.5rem)]">
          EspaçoLivre
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-[#3e5449] sm:text-xl">
          Uma plataforma para organizar a disponibilidade e as reservas de
          espaços para eventos.
        </p>
      </div>

      <div
        aria-hidden="true"
        className="landing-art relative aspect-[6/5] overflow-hidden rounded-2xl"
      >
        <div className="landing-art__arch" />
      </div>
    </main>
  );
}

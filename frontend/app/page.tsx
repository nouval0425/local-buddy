export default function Home() {
  return (
    <main className="flex-1 px-gutter-xl flex flex-col gap-section">
      <section className="flex flex-col gap-gutter-sm">
        <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <span
            className="material-symbols-outlined text-[14px]"
            aria-hidden="true"
          >
            location_on
          </span>
          <span className="font-mono text-mono-sm">Central Java Pilot</span>
        </div>

        <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
          Every place has a story to tell.
        </h1>

        <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-prose">
          Explore local heritage, uncover its meaning, and connect across
          languages.
        </p>
      </section>

      <section className="rounded-xl bg-light-primary text-light-on-primary overflow-hidden shadow-[0_20px_40px_-12px_rgba(22,36,31,0.34),inset_0_1px_0_rgba(255,255,255,0.16)] flex flex-col">
        <div className="relative w-full h-44 bg-light-primary-container overflow-hidden">
          <img
            src="/home1.png"
            alt="3D miniature diorama of a Javanese archway and brass compass"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-light-primary via-transparent to-transparent"></div>
        </div>
        <div className="p-gutter-xl pt-gutter-md flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-primary text-balance">
              See it. Understand it. Experience it.
            </h2>
            <p className="font-body text-body-sm text-light-on-primary-container text-pretty">
              Point your camera at a landmark or craft to reveal its story in
              the catalog.
            </p>
          </div>
          <a
            href="/explore"
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg shadow-[0_10px_22px_-6px_rgba(144,77,0,0.4),inset_0_1px_0_rgba(255,255,255,0.28)] hover:opacity-95 active:scale-[0.97] transition-transform duration-press ease-press"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              photo_camera
            </span>
            <span>Explore Central Java</span>
          </a>
        </div>
      </section>

      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Discover our heritage
          </h2>
          <a
            href="/explore"
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-secondary hover:opacity-80"
          >
            <span>See all</span>
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </a>
        </div>

        <div className="flex gap-gutter-md overflow-x-auto no-scrollbar pb-gutter-sm -mx-gutter-xl px-gutter-xl snap-x snap-mandatory">
          <a
            href="/culture/lawang-sewu"
            className="snap-start shrink-0 w-[236px] rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-[0_14px_32px_-8px_rgba(22,36,31,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_18px_36px_-8px_rgba(22,36,31,0.16)] active:scale-[0.98] transition-transform duration-press ease-press flex flex-col gap-gutter-md"
          >
            <div className="w-full h-36 rounded-lg bg-light-surface-container-low overflow-hidden">
              <img
                src="/explore1.png"
                alt="3D miniature of Lawang Sewu Semarang"
                className="w-full h-full object-cover"
              />
            </div>
            <header className="px-gutter-xs pb-gutter-xs flex flex-col gap-gutter-xs">
              <h3 className="font-title text-title-lg text-light-on-surface">
                Lawang Sewu
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Historic Landmark · Semarang
              </p>
            </header>
          </a>

          <a
            href="/culture/batik-making"
            className="snap-start shrink-0 w-[236px] rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-[0_14px_32px_-8px_rgba(22,36,31,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_18px_36px_-8px_rgba(22,36,31,0.16)] active:scale-[0.98] transition-transform duration-press ease-press flex flex-col gap-gutter-md"
          >
            <div className="w-full h-36 rounded-lg bg-light-surface-container-low overflow-hidden">
              <img
                src="/explore2.png"
                alt="3D render of traditional brass canting and batik cloth"
                className="w-full h-full object-cover"
              />
            </div>
            <header className="px-gutter-xs pb-gutter-xs flex flex-col gap-gutter-xs">
              <h3 className="font-title text-title-lg text-light-on-surface">
                Traditional Batik
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Cultural Craft · Pekalongan
              </p>
            </header>
          </a>
        </div>
      </section>

      <section>
        <a
          href="/talk"
          className="w-full rounded-lg bg-light-surface-container-lowest p-gutter-lg shadow-[0_12px_28px_-8px_rgba(22,36,31,0.10),inset_0_1px_0_rgba(255,255,255,0.9)] flex items-center justify-between gap-gutter-md active:scale-[0.98] transition-transform duration-press ease-press"
        >
          <div className="w-12 h-12 rounded-md bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[24px]"
              aria-hidden="true"
            >
              translate
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-title text-title-md text-light-on-surface">
              Break the language barrier
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Translate English ↔ Indonesian
            </p>
          </div>
          <span
            className="material-symbols-outlined text-light-primary shrink-0"
            aria-hidden="true"
          >
            arrow_forward
          </span>
        </a>
      </section>
    </main>
  );
}

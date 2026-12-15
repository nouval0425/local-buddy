"use client";
import { use } from "react";
import cards from "../../cards.json";
import { isCulture } from "../../api";
import { Phrases, useVoice } from "../../speech";
export default function Detail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const voice = useVoice();
  if (!isCulture(id))
    return (
      <main className="p-5">
        Unknown culture.{" "}
        <a className="link" href="/explore">
          Browse the catalog
        </a>
      </main>
    );
  const card = cards[id];
  return (
    <>
      <header className="px-gutter-xl pt-section pb-gutter-lg flex items-center justify-between gap-gutter-md">
        <a
          href="/explore"
          className="inline-flex items-center gap-gutter-xs min-h-[44px] pr-gutter-md text-light-primary font-label text-label-lg"
        >
          <span
            className="material-symbols-outlined text-[20px]"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Explore</span>
        </a>
        <span className="font-title text-title-md text-light-on-surface">
          {card.title}
        </span>
      </header>

      <main className="flex-1 px-gutter-xl flex flex-col gap-section">
        <section className="rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-[0_16px_36px_-10px_rgba(22,36,31,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] flex flex-col gap-gutter-md">
          <div className="w-full h-56 rounded-lg overflow-hidden bg-light-surface-container-low">
            <img
              src={card.image}
              alt={card.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="px-gutter-xs flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
              {card.location}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              Sample content
            </span>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md">
          <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
            {card.heading}
          </h1>

          <button
            onClick={() => voice.play(card.story, "en")}
            type="button"
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg shadow-[0_8px_18px_-6px_rgba(22,36,31,0.10),inset_0_1px_0_rgba(255,255,255,0.9)] active:scale-[0.97] transition-transform duration-press ease-press"
          >
            <span
              id="narrate-icon"
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              play_circle
            </span>
            <span id="narrate-label">Listen to story · Browser voice</span>
          </button>
          {voice.controls}
        </section>

        <section className="flex flex-col gap-gutter-md">
          {[
            ["Story", card.story],
            ["Cultural Meaning", card.meaning],
            ["Etiquette", card.etiquette],
          ].map(([title, body]) => (
            <article key={title} className="panel">
              <h2 className="text-title-lg">{title}</h2>
              <p>{body}</p>
            </article>
          ))}
        </section>
        <Phrases id={id} voice={voice} />
        <section className="panel">
          <h2 className="text-title-lg">Sources</h2>
          <a className="link" href={card.url}>
            {card.source}
          </a>
          <p>Visitor tips are suggestions pending local review.</p>
        </section>
        <section>
          <article className="rounded-xl bg-light-surface-container-lowest p-gutter-xl shadow-[0_14px_32px_-8px_rgba(22,36,31,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] flex flex-col gap-gutter-md">
            <header className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-secondary">
                Useful Phrase
              </span>
              <h3 className="font-title text-title-lg text-light-on-surface">
                May I take a photo?
              </h3>
            </header>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Bolehkah saya mengambil foto?
            </p>
            <footer>
              <button
                id="phrase-btn"
                type="button"
                className="inline-flex items-center gap-gutter-xs text-light-primary font-label text-label-lg"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  volume_up
                </span>
                <span id="phrase-label">Play pronunciation</span>
              </button>
            </footer>
          </article>
        </section>

        <section>
          <a
            href={"/talk?context=" + id}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg shadow-[0_10px_22px_-6px_rgba(22,36,31,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.97] transition-transform duration-press ease-press"
          >
            <span>Start a conversation</span>
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </a>
        </section>
      </main>
    </>
  );
}

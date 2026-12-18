"use client";
import Image from "next/image";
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
      <main className="reading">
        <h1>Story unavailable</h1>
        <a className="link" href="/explore">
          Browse the catalog
        </a>
      </main>
    );
  const card = cards[id];
  return (
    <main className="reading">
      <a href="/explore" className="link">
        <span className="material-symbols-outlined" aria-hidden>
          arrow_back
        </span>
        Explore
      </a>
      <h1>{card.title}</h1>
      <p>{card.location} · Sample content</p>
      <div className="photo">
        <Image
          src={card.image}
          alt={card.alt}
          fill
          sizes="(max-width: 800px) 92vw, 720px"
          fetchPriority="high"
          loading="eager"
        />
      </div>
      <section>
        <h2>{card.heading}</h2>
        <p>{card.story}</p>
        <button onClick={() => voice.play(card.story, "en")} className="link">
          <span className="material-symbols-outlined" aria-hidden>
            play_circle
          </span>
          Listen to story · Browser voice
        </button>
        {voice.controls}
      </section>
      <section>
        <h2>Cultural meaning</h2>
        <p>{card.meaning}</p>
      </section>
      <section>
        <h2>Etiquette</h2>
        <p>{card.etiquette}</p>
      </section>
      <Phrases id={id} voice={voice} />
      <section>
        <h2>Sources</h2>
        <a className="link" href={card.url}>
          {card.source}
        </a>
        <p>Visitor tips are suggestions pending local review.</p>
      </section>
      <a href={"/talk?context=" + id} className="action">
        <span className="material-symbols-outlined" aria-hidden>
          forum
        </span>
        Start a conversation
      </a>
    </main>
  );
}

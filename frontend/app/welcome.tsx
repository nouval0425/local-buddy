"use client";

import Image from "next/image";
import { useState } from "react";
import cards from "./cards.json";
import phrases from "./phrases.json";
import "./welcome.css";

export function Welcome({ children }: { children: React.ReactNode }) {
  const [entered, setEntered] = useState(false);
  const [english, indonesian] = phrases.general[0];
  const landmark = cards["lawang-sewu"];
  const craft = cards["batik-making"];

  function enter() {
    setEntered(true);
    document.cookie =
      "localbuddy-welcome=done; Path=/; Max-Age=31536000; SameSite=Lax";
  }

  if (entered) {
    return (
      <div
        className="arrival"
        ref={(element) => {
          if (!element) return;
          window.scrollTo(0, 0);
          element.querySelector("h1")?.focus({ preventScroll: true });
        }}
      >
        {children}
      </div>
    );
  }

  return (
    <main className="welcome">
      <div className="postcard">
        <div className="arch">
          <Image
            src={landmark.image}
            alt={landmark.alt}
            fill
            sizes="(min-width: 860px) 465px, 350px"
            loading="eager"
            fetchPriority="high"
          />
        </div>
        <img
          className="batik-print"
          src={craft.image}
          alt={craft.alt}
          width="960"
          height="640"
        />
        <div className="greeting">
          <p lang="id">{indonesian}</p>
          <p>{english}</p>
        </div>
      </div>
      <div className="welcome-copy">
        <h1>
          Welcome to <em>Local-Buddy.</em>
        </h1>
        <section>
          <span aria-hidden className="material-symbols-outlined">
            photo_camera
          </span>
          <div>
            <h2>Explore Central Java</h2>
            <p>
              Scan a photo to hear the story of Lawang Sewu or learn how
              artisans make batik.
            </p>
          </div>
        </section>
        <section>
          <span aria-hidden className="material-symbols-outlined">
            translate
          </span>
          <div>
            <h2>Talk with locals</h2>
            <p>
              Speak or type to translate between English and Indonesian, or
              listen to useful phrases.
            </p>
          </div>
        </section>
        <button className="action" onClick={enter}>
          Continue to Home
          <span aria-hidden className="material-symbols-outlined">
            arrow_forward
          </span>
        </button>
      </div>
    </main>
  );
}

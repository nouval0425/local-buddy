"use client";
import { useState } from "react";
import { Collection } from "../collection";

export default function Explore() {
  const [filter, setFilter] = useState("All");

  return (
    <main className="catalog">
      <div className="intro">
        <div>
          <h1>Explore Central Java</h1>
          <p>Choose a story or use a photo to find a match.</p>
        </div>
        <a href="/scan" className="action">
          <span className="material-symbols-outlined" aria-hidden>
            photo_camera
          </span>
          Scan a photo
        </a>
      </div>
      <section aria-label="Cultural collection">
        <div role="group" className="filters" aria-label="Filter collection">
          {["All", "Landmarks", "Crafts"].map((name) => (
            <button
              key={name}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <Collection filter={filter} />
      </section>
    </main>
  );
}

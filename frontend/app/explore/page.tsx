"use client";
import { useState } from "react";
export default function Explore() {
  const [filter, setFilter] = useState(0);
  return (
    <main className="flex-1 px-gutter-xl flex flex-col gap-section">
      <section className="flex flex-col gap-gutter-xs">
        <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
          Explore Central Java
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          Two curated cultural experiences to begin your journey.
        </p>
      </section>

      <section className="rounded-xl bg-light-primary text-light-on-primary p-gutter-xl shadow-[0_20px_40px_-12px_rgba(22,36,31,0.34),inset_0_1px_0_rgba(255,255,255,0.16)] flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-16 h-16 rounded-lg overflow-hidden bg-light-primary-container shrink-0 shadow-[0_8px_16px_-4px_rgba(0,0,0,0.3)]">
            <img
              src="/discover1.png"
              alt="3D cultural scanner lens"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-lg text-light-on-primary">
              What are you looking at?
            </h2>
            <p className="font-body text-body-sm text-light-on-primary-container">
              Point your camera at a supported subject to uncover its story.
            </p>
          </div>
        </div>
        <a
          href="/scan"
          className="inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg shadow-[0_10px_22px_-6px_rgba(144,77,0,0.4),inset_0_1px_0_rgba(255,255,255,0.28)] hover:opacity-95 active:scale-[0.97] transition-transform duration-press ease-press"
        >
          <span
            className="material-symbols-outlined text-[20px]"
            aria-hidden="true"
          >
            center_focus_strong
          </span>
          <span>Scan a cultural object</span>
        </a>
      </section>

      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Cultural collection
          </h2>
          <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
            {filter ? "1 experience" : "2 experiences"}
          </span>
        </div>

        <div
          className="flex items-center gap-gutter-sm"
          role="group"
          aria-label="Filter collection"
        >
          <button
            aria-pressed={filter === 0}
            onClick={() => setFilter(0)}
            className="rounded-full border px-3 text-label-sm aria-pressed:bg-light-primary aria-pressed:text-white"
          >
            All
          </button>
          <button
            aria-pressed={filter === 1}
            onClick={() => setFilter(1)}
            className="rounded-full border px-3 text-label-sm aria-pressed:bg-light-primary aria-pressed:text-white"
          >
            Landmarks
          </button>
          <button
            aria-pressed={filter === 2}
            onClick={() => setFilter(2)}
            className="rounded-full border px-3 text-label-sm aria-pressed:bg-light-primary aria-pressed:text-white"
          >
            Crafts
          </button>
        </div>

        <div className="flex flex-col gap-gutter-lg">
          <a
            hidden={filter === 2}
            href="/culture/lawang-sewu"
            className="collection-card rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-[0_14px_32px_-8px_rgba(22,36,31,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] active:scale-[0.98] transition-transform duration-press ease-press flex flex-col gap-gutter-md"
          >
            <div className="w-full h-44 rounded-lg bg-light-surface-container-low overflow-hidden">
              <img
                src="/explore1.png"
                alt="3D miniature of Lawang Sewu Semarang"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="px-gutter-xs pb-gutter-xs flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Lawang Sewu
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Historic Landmark · Semarang
                </p>
              </div>
              <span className="w-10 h-10 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </span>
            </div>
          </a>

          <a
            hidden={filter === 1}
            href="/culture/batik-making"
            className="collection-card rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-[0_14px_32px_-8px_rgba(22,36,31,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] active:scale-[0.98] transition-transform duration-press ease-press flex flex-col gap-gutter-md"
          >
            <div className="w-full h-44 rounded-lg bg-light-surface-container-low overflow-hidden">
              <img
                src="/explore2.png"
                alt="3D render of traditional brass canting and batik cloth"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="px-gutter-xs pb-gutter-xs flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Traditional Batik
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Cultural Craft · Pekalongan
                </p>
              </div>
              <span className="w-10 h-10 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </span>
            </div>
          </a>
        </div>
      </section>
    </main>
  );
}

"use client";
import { useState, useEffect, useRef } from "react";
import phrases from "./phrases.json";
import { isCulture, Language } from "./api";
export function useVoice() {
  const [status, set] = useState("");
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  function stop() {
    current.current = null;
    window.speechSynthesis?.cancel();
    set("");
  }
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    function reset() {
      current.current = null;
      window.speechSynthesis?.cancel();
    }
    window.addEventListener("pagehide", reset);
    return () => {
      reset();
      window.removeEventListener("pagehide", reset);
    };
  }, []);
  function play(text: string, lang: Language) {
    stop();
    const locale = lang === "id" ? "id-ID" : "en-GB";
    const unavailable = () =>
      set(
        lang === "id"
          ? "Install an Indonesian voice to hear this text."
          : "Install a UK English voice to hear this text.",
      );
    if (!window.speechSynthesis) return unavailable();
    const voices = speechSynthesis.getVoices();
    const matches = voices.filter(
      (v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang,
    );
    const exact = matches.filter(
      (v) => v.lang.replace("_", "-").toLowerCase() === locale.toLowerCase(),
    );
    const candidates = exact.length ? exact : matches;
    const voice =
      candidates.find((v) => /natural|neural|enhanced/i.test(v.name)) ??
      candidates.find((v) => v.default) ??
      candidates[0];
    if (voices.length && !voice) return unavailable();
    const u = new SpeechSynthesisUtterance(text);
    current.current = u;
    u.lang = voice?.lang.replace("_", "-") ?? locale;
    u.voice = voice ?? null;
    u.onend = () => {
      if (current.current === u)
        set(
          lang === "en" && voice && !exact.length
            ? "UK voice unavailable. Played with another English voice."
            : "",
        );
    };
    u.onerror = () => {
      if (current.current === u) unavailable();
    };
    set("Playing");
    speechSynthesis.speak(u);
  }
  return {
    play,
    stop,
    controls: (
      <div role="status" className="text-body-sm">
        {status === "Playing" ? (
          <button className="link" onClick={stop}>
            Stop playback
          </button>
        ) : (
          status
        )}
      </div>
    ),
  };
}
export function Phrases({
  id,
  voice,
}: {
  id: string;
  voice: ReturnType<typeof useVoice>;
}) {
  const list = phrases[isCulture(id) ? id : "general"];
  const [index, select] = useState(0);
  const [en, ind] = list[index];
  return (
    <section className="panel">
      <h2 className="text-title-lg">Useful phrases</h2>
      <p className="text-body-sm">Sample content · Browser voice</p>
      <label htmlFor="phrase">Select phrase</label>
      <select
        id="phrase"
        className="w-full min-w-0 border rounded p-2"
        aria-label="Select phrase"
        value={index}
        onChange={(e) => {
          const n = Number(e.target.value);
          select(n);
          voice.play(list[n][1], "id");
        }}
      >
        {list.map(([label], i) => (
          <option key={label} value={i}>
            {label}
          </option>
        ))}
      </select>
      <strong>{en}</strong>
      <p lang="id">{ind}</p>
      <button className="link gap-2" onClick={() => voice.play(ind, "id")}>
        <span aria-hidden className="material-symbols-outlined">
          volume_up
        </span>
        Play pronunciation
      </button>
      {voice.controls}
    </section>
  );
}

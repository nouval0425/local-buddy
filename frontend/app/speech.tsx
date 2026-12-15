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
    const unavailable = () =>
      set("Voice unavailable. Read the text or install a matching voice.");
    if (!window.speechSynthesis) return unavailable();
    const voices = speechSynthesis.getVoices(),
      voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
    if (voices.length && !voice) return unavailable();
    const u = new SpeechSynthesisUtterance(text);
    current.current = u;
    u.lang = lang === "id" ? "id-ID" : "en-US";
    u.voice = voice ?? null;
    u.onend = () => {
      if (current.current === u) set("");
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
      <select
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

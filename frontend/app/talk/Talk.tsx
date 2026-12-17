"use client";
import { useReadiness } from "../readiness";
import { useEffect, useState, useRef } from "react";
import { Language, ServiceError, translate, demo, isCulture } from "../api";
import { Phrases, useVoice } from "../speech";
import cards from "../cards.json";
type Turn = { lang: Language; text: string; result: string };
type Capture = { rec: MediaRecorder; timer: number; tick: number };
function finish(c: Capture | null, discard = true) {
  if (!c) return;
  clearInterval(c.tick);
  clearTimeout(c.timer);
  if (discard) c.rec.onstop = null;
  if (c.rec.state !== "inactive") c.rec.stop();
  c.rec.stream.getTracks().forEach((t) => t.stop());
}
export default function Talk({ id }: { id: string }) {
  const service = useReadiness("talk");
  const voice = useVoice();
  const [turns, setTurns] = useState<Turn[]>([]),
    [draft, setDraft] = useState(""),
    [review, setReview] = useState(false),
    [lang, setLang] = useState<Language>("en"),
    [edit, setEdit] = useState<number | null>(null),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [seconds, setSeconds] = useState<number | null>(null);
  const recording = seconds !== null;
  const capture = useRef<Capture | null>(null),
    life = useRef(new AbortController()),
    input = useRef<HTMLInputElement>(null),
    end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    life.current = controller;
    function cleanup() {
      controller.abort();
      finish(capture.current);
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    window.addEventListener("pagehide", cleanup);
    window.addEventListener("pageshow", restore);
    return () => {
      cleanup();
      window.removeEventListener("pagehide", cleanup);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  function reset() {
    setReview(false);
    setDraft("");
    setEdit(null);
    setStatus("");
  }
  async function submit(value: string | Blob, source: Language) {
    voice.stop();
    setBusy(true);
    setStatus(
      typeof value === "string"
        ? "Translating…"
        : "Transcribing and translating…",
    );
    const { signal } = life.current;
    try {
      const data = await translate(value, source, signal);
      if (signal.aborted) return;
      if (
        data.source_language !== source ||
        data.target_language !== (source === "en" ? "id" : "en")
      )
        throw new ServiceError("invalid_response");
      if (!data.transcript?.trim() || !data.translated_text?.trim())
        throw new ServiceError("no_speech");
      const turn = {
        lang: source,
        text: data.transcript,
        result: data.translated_text,
      };
      setTurns((old) =>
        edit === null
          ? [...old, turn]
          : old.map((item, i) => (i === edit ? turn : item)),
      );
      reset();
      voice.play(turn.result, source === "en" ? "id" : "en");
      requestAnimationFrame(() =>
        end.current?.scrollIntoView({ block: "end" }),
      );
    } catch (e) {
      if (signal.aborted) return;
      if (e instanceof ServiceError && e.transcript) {
        setDraft(e.transcript);
        setReview(e.code === "unclear_speech");
      }
      if (!(e instanceof ServiceError))
        setStatus("Connection failed. Try again or type a message.");
      else if (source === "id" && e.code === "unclear_speech")
        setStatus("Suaranya kurang jelas. Cek teks sebelum dikirim atau rekam ulang.");
      else if (source === "id" && e.code === "no_speech")
        setStatus("Suara belum terdengar. Dekatkan mikrofon atau ketik pesan.");
      else setStatus(e.message);
    } finally {
      setBusy(false);
    }
  }
  function stop(discard: boolean) {
    finish(capture.current, discard);
    setSeconds(null);
    if (!discard) setBusy(true);
    else setStatus("Recording discarded.");
  }
  async function mic(source: Language) {
    if (recording) {
      stop(false);
      return;
    }
    if (busy) return;
    setLang(source);
    setBusy(true);
    setStatus("Waiting for microphone…");
    voice.stop();
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (life.current.signal.aborted) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onerror = () => {
        stop(true);
        setBusy(false);
        setStatus("Recording failed. Type instead.");
      };
      rec.onstop = () => {
        if (life.current.signal.aborted) return;
        const blob = new Blob(chunks, { type: rec.mimeType });
        if (blob.size > 3 * 1024 * 1024) {
          setStatus("Recording too large. Try a shorter message.");
          setBusy(false);
        } else if (blob.size) void submit(blob, source);
        else {
          setStatus("No audio. Try again or type.");
          setBusy(false);
        }
      };
      rec.start();
      if (review) reset();

      capture.current = {
        rec,
        timer: window.setTimeout(() => stop(false), 14900),
        tick: window.setInterval(
          () => setSeconds((s) => (s === null ? null : s + 1)),
          1000,
        ),
      };
      setStatus("");
      setSeconds(0);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setStatus("Microphone unavailable. Allow access or type below.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="flex-1 px-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
            Talk without barriers.
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            One device, two languages. Speak or type to connect naturally.
          </p>
        </div>

        <div className="w-full h-32 rounded-xl overflow-hidden bg-light-surface-container-low shadow-[0_12px_28px_-8px_rgba(22,36,31,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]">
          <img
            src="/talk1.png"
            alt="3D ceramic speech bubbles for bilingual translation"
            className="w-full h-full object-cover"
          />
        </div>
      </section>
      <details>
        <summary className="text-title-md">
          {isCulture(id) ? cards[id].title : "General"} phrases
        </summary>
        <Phrases id={id} voice={voice} />
      </details>
      <section aria-live="polite" className="grid gap-3">
        {!turns.length && <p>Speak or type your first message.</p>}
        {turns.map((turn, i) => (
          <article
            className={
              turn.lang === "en"
                ? "panel"
                : "panel bg-light-secondary-container"
            }
            key={i}
          >
            <h2 className="text-mono-sm font-mono">
              {turn.lang === "en"
                ? "English → Indonesian"
                : "Indonesia → English"}
            </h2>
            <p lang={turn.lang}>{turn.text}</p>
            <strong lang={turn.lang === "en" ? "id" : "en"}>
              {demo || service.fixture ? "Sample output · " : ""}
              {turn.result}
            </strong>
            <div className="flex justify-between">
              <button
                className="link"
                disabled={busy || recording}
                onClick={() =>
                  voice.play(turn.result, turn.lang === "en" ? "id" : "en")
                }
              >
                Replay
              </button>
              <button
                className="link"
                disabled={busy || recording}
                onClick={() => {
                  setReview(false);
                  setEdit(i);
                  setLang(turn.lang);
                  setDraft(turn.text);
                  input.current?.focus();
                }}
              >
                Edit original
              </button>
            </div>
          </article>
        ))}
        {!!turns.length && (
          <button
            disabled={busy || recording}
            onClick={() => {
              if (confirm("Clear Conversation?")) {
                voice.stop();
                setTurns([]);
                reset();
              }
            }}
          >
            Clear Conversation
          </button>
        )}
        <div ref={end} className="scroll-mb-96" />
      </section>
      <section className="panel sticky bottom-[calc(84px+env(safe-area-inset-bottom))] md:bottom-2 z-10 p-3">
        {demo && (
          <p className="text-body-sm text-light-secondary">
            Simulation · Fixed examples only. No live translation.
          </p>
        )}
        {service.notice}
        {voice.controls}
        <p role="status" className="text-body-sm">
          {recording ? "Recording · " + seconds + " / 15 s" : status}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["en", "id"] as const).map((l) => (
            <button
              key={l}
              lang={l}
              className="rounded-md bg-light-surface-container-low p-2 text-label-sm aria-pressed:bg-light-primary aria-pressed:text-white"
              disabled={
                (!recording && !service.canSpeak(l)) ||
                busy ||
                edit !== null ||
                !!draft ||
                (recording && lang !== l)
              }
              aria-pressed={lang === l}
              onClick={() => mic(l)}
            >
              <span
                aria-hidden
                className="material-symbols-outlined block mx-auto"
              >
                {recording && lang === l ? "stop" : "mic"}
              </span>
              {recording && lang === l
                ? l === "id"
                  ? "Ketuk lagi untuk selesai"
                  : "Stop"
                : l === "en"
                  ? "Speak English"
                  : "Bicara Bahasa Indonesia"}
            </button>
          ))}
        </div>
        {recording ? (
          <button onClick={() => stop(true)}>Cancel</button>
        ) : (
          <form
            className="grid gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim() && !busy && service.canType(lang))
                void submit(draft.trim(), lang);
            }}
          >
            <select
              aria-label="Typing direction"
              disabled={busy || edit !== null || review}
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
            >
              <option value="en">English → Indonesian</option>
              <option value="id">Indonesia → English</option>
            </select>
            <div className="flex gap-1">
              <input
                ref={input}
                autoComplete="off"
                aria-label="Message"
                className="min-w-0 flex-1 border px-2 rounded"
                value={draft}
                maxLength={1000}
                disabled={busy}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (review && !e.target.value) reset();
                }}
                placeholder={
                  lang === "en"
                    ? "Type in English"
                    : "Ketik dalam bahasa Indonesia"
                }
              />
              <button
                className="action"
                disabled={busy || !draft.trim() || !service.canType(lang)}
              >
                {edit === null ? "Send" : "Update"}
              </button>
            </div>
            {review && (
              <button
                type="button"
                disabled={busy || !service.canSpeak(lang)}
                onClick={() => mic(lang)}
              >
                {lang === "id" ? "Rekam ulang" : "Record again"}
              </button>
            )}
            {edit !== null && (
              <button type="button" disabled={busy} onClick={reset}>
                Cancel edit
              </button>
            )}
          </form>
        )}
      </section>
    </main>
  );
}

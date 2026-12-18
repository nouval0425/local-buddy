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
    <main className="talk">
      <section>
        <h1>Talk together</h1>
        <p>Translate between English and Indonesian on one device.</p>
      </section>
      <details>
        <summary>
          {isCulture(id) ? cards[id].title : "General"} phrases
        </summary>
        <Phrases id={id} voice={voice} />
      </details>
      <section aria-live="polite" className="conversation">
        {!turns.length && (
          <div className="empty-chat">
            <span aria-hidden className="material-symbols-outlined">forum</span>
            <p>Tap a microphone or type a message.</p>
            <p lang="id">Ketuk mikrofon atau ketik pesan.</p>
          </div>
        )}
        {turns.map((turn, i) => (
          <article
            className={turn.lang === "en" ? "panel" : "panel reply"}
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
      <section className="panel composer">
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
              className="microphone"
              disabled={
                (!recording && !service.canSpeak(l)) ||
                busy ||
                edit !== null ||
                !!draft ||
                (recording && lang !== l)
              }
              aria-pressed={recording && lang === l}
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
            className="grid gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim() && !busy && service.canType(lang))
                void submit(draft.trim(), lang);
            }}
          >
            <label htmlFor="direction">Typing direction</label>
            <select
              id="direction"
              aria-label="Typing direction"
              disabled={busy || edit !== null || review}
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
            >
              <option value="en">English → Indonesian</option>
              <option value="id">Indonesia → English</option>
            </select>
            <label htmlFor="message">Message</label>
            <div className="flex gap-2">
              <input
                id="message"
                ref={input}
                autoComplete="off"
                aria-label="Message"
                className="min-w-0 flex-1"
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

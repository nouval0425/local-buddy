import { useEffect, useState } from "react";
import { demo, getServices, Services, Language } from "./api";

const translation = { en: "translate_en_id", id: "translate_id_en" } as const;

export function useReadiness(page: "scan" | "talk") {
  const [services, setServices] = useState<Services | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    getServices(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setServices(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setServices(null);
      });
    return () => controller.abort();
  }, [attempt]);
  const ready = (key: keyof Services) =>
    demo || services?.[key].state === "ready";
  const canType = (lang: Language) => ready(translation[lang]);
  const canSpeak = (lang: Language) => canType(lang) && ready("transcription");
  const keys: (keyof Services)[] =
    page === "scan"
      ? ["vision"]
      : ["transcription", "translate_en_id", "translate_id_en"];
  const missing = keys.filter((k) => !ready(k));
  const loading = missing.some((k) => services?.[k].state === "loading");
  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => retry((n) => n + 1), 2000);
    return () => window.clearTimeout(timer);
  }, [loading, services]);
  const fixture = keys.some(
    (k) => services?.[k].model_version === "fixture-only",
  );
  function message() {
    if (services === undefined) return "Checking service availability…";
    if (!services) return "Cannot reach the service. Check your connection.";
    if (page === "scan")
      return (
        (loading ? "Scanner is starting." : "Scanner unavailable.") +
        " Choose a culture manually or check again."
      );
    if (loading) return "Language services are starting. Check again shortly.";
    if (!canType("id") && !canType("en"))
      return "Live translation unavailable. You can still use the phrases above.";
    const messages = [];
    if (!ready("transcription"))
      messages.push("Voice input unavailable. Type instead.");
    if (!canType("en")) messages.push("English to Indonesian unavailable.");
    if (!canType("id")) messages.push("Indonesian to English unavailable.");
    return messages.join(" ");
  }
  const notice = missing.length ? (
    <div role="status" className="text-body-sm text-light-secondary">
      {message()}{" "}
      {services !== undefined && (
        <button
          type="button"
          className="link"
          onClick={() => {
            setServices(undefined);
            retry((n) => n + 1);
          }}
        >
          Check again
        </button>
      )}
    </div>
  ) : fixture ? (
    <p className="text-body-sm text-light-secondary">
      Simulation · Test server with fixed results.
    </p>
  ) : null;
  return { notice, canAnalyze: ready("vision"), canSpeak, canType, fixture };
}

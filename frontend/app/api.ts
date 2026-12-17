import fixtures from "./fixtures.json";
export type Language = "en" | "id";
export type Culture = "lawang-sewu" | "batik-making";
export function isCulture(id: unknown): id is Culture {
  return id === "lawang-sewu" || id === "batik-making";
}
type Prediction = {
  accepted: boolean;
  label: string;
  culture_id: Culture | null;
  rejection_reason: string | null;
  inference_ms: number;
  model_version: string;
  confidence: number;
};
type Translation = {
  source_language: Language;
  target_language: Language;
  translated_text: string;
  translation_ms: number;
};
type Spoken = Translation & {
  transcript: string;
  transcription_ms: number;
  total_processing_ms: number;
};
const origin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
export const demo = !origin;

const names = [
  "vision",
  "transcription",
  "translate_en_id",
  "translate_id_en",
] as const;
type ModelState = "ready" | "failed" | "loading" | "unconfigured";
export type Services = Record<
  (typeof names)[number],
  { state: ModelState; model_version: string | null }
>;
export async function getServices(signal: AbortSignal): Promise<Services> {
  const response = await fetch(origin + "/api/v1/status", {
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
  });
  if (!response.ok) throw new Error("Status unavailable");
  const { services } = await response.json();
  if (
    !names.every((name) =>
      ["ready", "failed", "loading", "unconfigured"].includes(
        services?.[name]?.state,
      ),
    )
  )
    throw new Error("Invalid service status");
  return services;
}
const errors: Record<string, string> = {
  invalid_media: "Unsupported file. Choose another photo or record again.",
  no_speech: "No speech detected. Speak again or type.",
  unclear_speech: "Check the words below before sending, or record again.",
  busy: "Service busy. Try again shortly.",
  model_unavailable: "Model not ready. Try again shortly.",
  model_failure: "Processing failed. Try again shortly.",
  audio_too_long:
    "Recording exceeded 15 seconds. Record a shorter message or type.",
  upload_too_large:
    "File too large. Choose a smaller photo or record a shorter message.",
  invalid_text: "Shorten your message and try again.",
  processing_timeout: "Processing took too long. Please retry.",
  upload_timeout: "Upload timed out. Check your connection and retry.",
};
export class ServiceError extends Error {
  constructor(
    public code: string,
    public transcript?: string,
  ) {
    super(
      errors[code] ?? "Service unavailable. Check your connection and retry.",
    );
  }
}
async function post<T>(
  path: string,
  body: FormData | string,
  signal: AbortSignal,
): Promise<T> {
  const res = await fetch(origin + "/api/v1/" + path, {
    method: "POST",
    body,
    headers:
      typeof body === "string"
        ? { "Content-Type": "application/json" }
        : undefined,
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    cache: "no-store",
    credentials: "omit",
  });
  const data = await res.json();
  if (!res.ok) throw new ServiceError(data.error?.code, data.error?.transcript);
  return data;
}
async function sample<T>(data: T, signal: AbortSignal) {
  await new Promise((r) => setTimeout(r, 450));
  signal.throwIfAborted();
  return data;
}
export function predict(
  file: File,
  outcome: string,
  signal: AbortSignal,
): Promise<Prediction> {
  if (demo)
    return sample(
      outcome === "unknown"
        ? fixtures.vision_reject
        : {
            accepted: true,
            rejection_reason: null,
            inference_ms: fixtures.vision_accept.inference_ms,
            model_version: fixtures.vision_accept.model_version,
            confidence: fixtures.vision_accept.confidence,
            culture_id:
              outcome === "batik-making"
                ? ("batik-making" as const)
                : ("lawang-sewu" as const),
            label:
              outcome === "batik-making"
                ? "batik_canting_activity"
                : "lawang_sewu",
          },
      signal,
    );
  const body = new FormData();
  body.append("image", file);
  return post("vision/predict", body, signal);
}
export async function translate(
  input: string | Blob,
  source_language: Language,
  signal: AbortSignal,
) {
  const target_language = source_language === "en" ? "id" : "en";
  const fixture =
    fixtures[source_language === "en" ? "process_en" : "process_id"];
  if (typeof input === "string") {
    const result = demo
      ? await sample(
          {
            source_language,
            target_language,
            translated_text: fixture.translated_text,
            translation_ms: fixture.translation_ms,
          },
          signal,
        )
      : await post<Translation>(
          "talk/translate",
          JSON.stringify({ text: input, source_language }),
          signal,
        );
    return { ...result, transcript: input };
  }
  const body = new FormData();
  body.append(
    "audio",
    input,
    input.type.includes("mp4") ? "turn.mp4" : "turn.webm",
  );
  body.append("source_language", source_language);
  return demo
    ? sample({ ...fixture, source_language, target_language }, signal)
    : post<Spoken>("talk/process", body, signal);
}

"use client";
import { useReadiness } from "../readiness";
import { useEffect, useRef, useState } from "react";
import { demo, predict, isCulture, ServiceError } from "../api";
import { useRouter } from "next/navigation";
export default function Scan() {
  const service = useReadiness("scan");
  const router = useRouter();
  const stream = useRef<MediaStream | null>(null),
    life = useRef(new AbortController());
  const [camera, setCamera] = useState<MediaStream | null>(null),
    [cameraReady, setCameraReady] = useState(false),
    [file, setFile] = useState<File>(),
    [preview, setPreview] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [outcome, setOutcome] = useState("unknown");
  useEffect(() => {
    const controller = new AbortController();
    life.current = controller;
    function cleanup() {
      controller.abort();
      stream.current?.getTracks().forEach((t) => t.stop());
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    window.addEventListener("pageshow", restore);
    window.addEventListener("pagehide", cleanup);
    return () => {
      cleanup();
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("pagehide", cleanup);
    };
  }, []);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function choose(f?: File) {
    if (!f) return;
    release();
    setMessage("");
    setFile(undefined);
    setPreview("");
    const supported = f.type
      ? ["image/jpeg", "image/png", "image/webp"].includes(f.type)
      : /\.(jpe?g|png|webp)$/i.test(f.name);
    if (!f.size || f.size > 8 * 1024 * 1024 || !supported) {
      setMessage("Choose a JPEG, PNG or WebP photo up to 8 MB.");
      return;
    }
    const url = URL.createObjectURL(f);
    const image = new Image();
    image.onload = () => {
      const { naturalWidth: width, naturalHeight: height } = image;
      if (life.current.signal.aborted) {
        URL.revokeObjectURL(url);
        return;
      }
      if (Math.min(width, height) < 16 || width * height > 25_000_000) {
        URL.revokeObjectURL(url);
        setMessage("Choose a photo at least 16 pixels on each side and up to 25 megapixels.");
      } else {
        setFile(f);
        setPreview(url);
      }
      setBusy(false);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setMessage("Cannot read this photo. Choose another.");
      setBusy(false);
    };
    setBusy(true);
    image.src = url;
  }
  function release() {
    stream.current?.getTracks().forEach((t) => t.stop());
    setCameraReady(false);
    setCamera(null);
  }
  async function open() {
    setBusy(true);
    setMessage("");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (life.current.signal.aborted) release();
      else setCamera(stream.current);
    } catch {
      setMessage(
        "Camera access unavailable. Allow camera access or choose from gallery.",
      );
    } finally {
      setBusy(false);
    }
  }
  function hasFrame(video: HTMLVideoElement) {
    return video.readyState >= 2 && Math.min(video.videoWidth, video.videoHeight) >= 16;
  }
  function capture() {
    const video = document.querySelector("video")!;
    if (!hasFrame(video)) {
      setMessage("Wait for the camera or choose from gallery.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    setBusy(true);
    release();
    canvas.toBlob(
      (blob) => {
        if (life.current.signal.aborted) return;
        setBusy(false);
        if (blob) choose(new File([blob], "photo.jpg", { type: "image/jpeg" }));
        else setMessage("Try another photo.");
      },
      "image/jpeg",
      0.92,
    );
  }
  async function analyze() {
    if (!file || busy || !service.canAnalyze) return;
    setBusy(true);
    setMessage("");
    const { signal } = life.current;
    try {
      const result = await predict(file, outcome, signal);
      if (signal.aborted) return;
      if (result.accepted && isCulture(result.culture_id)) {
        router.push("/culture/" + result.culture_id);
        return;
      }
      setMessage(
        "No match. Try the exterior of Lawang Sewu or a hand using a canting on cloth.",
      );
    } catch (e) {
      if (e instanceof ServiceError && e.code === "invalid_media") {
        setFile(undefined);
        setPreview("");
      }
      setMessage(
        e instanceof ServiceError
          ? e.message
          : "Could not reach the scanner. Check your connection and try again.",
      );
    }
    setBusy(false);
  }
  return (
    <>
      <header className="px-gutter-xl pt-section pb-gutter-lg flex items-center justify-between gap-gutter-md">
        <a
          href="/explore"
          className="inline-flex items-center gap-gutter-xs min-h-[44px] pr-gutter-md text-light-primary font-label text-label-lg"
        >
          <span
            className="material-symbols-outlined text-[20px]"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Back</span>
        </a>
        <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant">
          {demo || service.fixture ? "Simulation" : "AI Scanner"}
        </span>
      </header>

      <main className="flex-1 px-gutter-xl flex flex-col gap-section">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
            {demo || service.fixture ? "Preview a scan" : "Discover with AI"}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Capture Lawang Sewu&#39;s exterior or a batik-making activity. You
            decide when to analyze.
          </p>
          {service.notice}
        </section>

        <section className="rounded-xl bg-light-primary p-gutter-lg shadow-[0_20px_40px_-12px_rgba(22,36,31,0.34),inset_0_1px_0_rgba(255,255,255,0.16)] flex flex-col gap-gutter-md">
          <div className="relative w-full h-64 rounded-lg overflow-hidden bg-light-primary-container">
            {camera ? (
              <video
                autoPlay
                playsInline
                muted
                className="h-full w-full object-contain"
                onLoadedData={(e) => setCameraReady(hasFrame(e.currentTarget))}
                onResize={(e) => setCameraReady(hasFrame(e.currentTarget))}
                ref={(el) => {
                  if (el && el.srcObject !== camera) el.srcObject = camera;
                }}
              />
            ) : preview ? (
              <img
                alt="Selected photo"
                src={preview}
                className="w-full h-full object-contain"
              />
            ) : (
              <>
                <img
                  id="preview-img"
                  src="/discover1.png"
                  alt="3D cultural scanner viewfinder"
                  className="w-full h-full object-cover"
                />

                <div className="absolute inset-4 pointer-events-none border-2 border-dashed border-light-on-primary/45 rounded-md flex items-end justify-center p-gutter-md">
                  <span className="font-label text-label-sm px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/95 text-light-on-surface border border-light-outline-variant">
                    Align landmark or craft inside frame
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between text-light-on-primary-container px-gutter-xs">
            <span className="font-body text-body-sm">
              No photo is uploaded automatically
            </span>
            <span
              className="material-symbols-outlined text-[18px] text-accent"
              aria-hidden="true"
            >
              verified_user
            </span>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md">
          {demo && (
            <label>
              Simulation only. Choose the result
              <select
                className="w-full rounded border p-2"
                value={outcome}
                disabled={busy}
                onChange={(e) => setOutcome(e.target.value)}
              >
                <option value="unknown">Unknown</option>
                <option value="lawang-sewu">Lawang Sewu</option>
                <option value="batik-making">Batik making</option>
              </select>
            </label>
          )}
          {camera && (
            <>
              <button className="action" disabled={!cameraReady} onClick={capture}>
                Capture
              </button>
              <button onClick={release}>Cancel</button>
            </>
          )}
          {message && <p role="alert">{message}</p>}
          {preview && !camera && (
            <button
              className="action"
              disabled={busy || !service.canAnalyze}
              onClick={analyze}
            >
              {busy ? "Analyzing…" : "Analyze Photo"}
            </button>
          )}
          <button
            disabled={busy || !!camera}
            onClick={open}
            type="button"
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg shadow-[0_10px_22px_-6px_rgba(22,36,31,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.97] transition-transform duration-press ease-press"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              photo_camera
            </span>
            <span>{preview ? "Retake" : "Take photo"}</span>
          </button>

          <label
            className="relative focus-within:outline focus-within:outline-accent has-[:disabled]:opacity-60 w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg shadow-[0_8px_18px_-6px_rgba(22,36,31,0.10),inset_0_1px_0_rgba(255,255,255,0.9)] active:scale-[0.97] transition-transform duration-press ease-press"
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              disabled={busy}
              onChange={(e) => {
                choose(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              photo_library
            </span>
            <span>
              {preview ? "Choose another photo" : "Choose from gallery"}
            </span>
          </label>
        </section>

        <section className="rounded-lg bg-light-secondary-container p-gutter-lg flex items-start gap-gutter-md">
          <span
            className="material-symbols-outlined text-[20px] text-light-on-secondary-container shrink-0 mt-0.5"
            aria-hidden="true"
          >
            lightbulb
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-secondary-container">
              Supported in this pilot
            </h2>
            <p className="font-body text-body-sm text-light-on-secondary-container">
              Lawang Sewu Semarang and traditional batik making in Pekalongan.
            </p>
          </div>
        </section>

        <a className="link" href="/explore">
          Choose a culture manually
        </a>
      </main>
    </>
  );
}

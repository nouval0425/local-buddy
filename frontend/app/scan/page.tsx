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
        setMessage(
          "Choose a photo at least 16 pixels on each side and up to 25 megapixels.",
        );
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
    return (
      video.readyState >= 2 &&
      Math.min(video.videoWidth, video.videoHeight) >= 16
    );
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
    <main className="scan">
      <div className="scan-intro">
        <a href="/explore" className="link">
          <span aria-hidden className="material-symbols-outlined">
            arrow_back
          </span>
          Explore
        </a>
        <h1>{demo || service.fixture ? "Preview a scan" : "Scan a photo"}</h1>
        <p>
          Frame the outside of Lawang Sewu or a hand drawing on batik cloth with
          a canting.
        </p>
        {service.notice}
      </div>
      <section className="viewfinder" aria-label="Photo preview">
        {camera ? (
          <video
            autoPlay
            playsInline
            muted
            onLoadedData={(e) => setCameraReady(hasFrame(e.currentTarget))}
            onResize={(e) => setCameraReady(hasFrame(e.currentTarget))}
            ref={(el) => {
              if (el && el.srcObject !== camera) el.srcObject = camera;
            }}
          />
        ) : preview ? (
          <img alt="Selected photo" src={preview} />
        ) : (
          <figure>
            <img src="/sewu-04.jpg" alt="Exterior of Lawang Sewu" />
            <img src="/batik-03.jpg" alt="Applying wax with a canting" />
            <figcaption>Examples of what you can scan</figcaption>
          </figure>
        )}
      </section>
      <section className="scan-tools">
        {demo && (
          <label>
            Simulation only. Choose the result
            <select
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
        {message && <p role="alert">{message}</p>}
        {camera ? (
          <>
            <button
              className="action"
              disabled={!cameraReady}
              onClick={capture}
            >
              Capture
            </button>
            <button onClick={release}>Cancel</button>
          </>
        ) : (
          <>
            {preview && (
              <button
                className="action"
                disabled={busy || !service.canAnalyze}
                onClick={analyze}
              >
                {busy ? "Analyzing…" : "Analyze Photo"}
              </button>
            )}
            <button
              disabled={busy}
              onClick={open}
              className={preview ? "action secondary" : "action"}
            >
              <span className="material-symbols-outlined" aria-hidden>
                photo_camera
              </span>
              <span>{preview ? "Retake" : "Take photo"}</span>
            </button>
            <label className="action secondary upload">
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
              <span className="material-symbols-outlined" aria-hidden>
                photo_library
              </span>
              <span>{preview ? "Choose another photo" : "Choose from gallery"}</span>
            </label>
            <p className="text-body-sm">
              JPEG, PNG or WebP up to 8 MB.
              {!demo && " Only Analyze Photo sends your image."}
            </p>
          </>
        )}
        <a className="link" href="/explore">
          Choose a culture manually
        </a>
      </section>
    </main>
  );
}

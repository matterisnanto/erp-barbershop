"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CircleAlert,
  ImagePlus,
  Loader2,
  Lock,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  captureVideoFrame,
  imageFileToCapture,
  type ImageCapture,
} from "@/lib/media/image";
import { isCameraSupported, startCamera, stopCamera } from "@/lib/hrm/selfie";

interface PhotoCaptureProps {
  capture: ImageCapture | null;
  onCapture: (capture: ImageCapture | null) => void;
  disabled?: boolean;
  /** `user` for a selfie, `environment` for photographing the customer. */
  facingMode?: "user" | "environment";
  label?: string;
  /** Shot shown while nothing has been captured yet. */
  pendingLabel?: string;
  hint?: string;
  /** Offer a file picker next to the live camera. */
  allowUpload?: boolean;
}

/**
 * Camera and gallery capture for any photo the app needs: attendance selfies,
 * customer haircut results and RTV damage evidence.
 *
 * The frame is downscaled and JPEG-encoded in the browser, so roughly 60–120 kB
 * is what has to survive the trip to Supabase Storage — or sit in IndexedDB
 * until the network returns.
 *
 * Security context is checked up front: `getUserMedia` is simply unavailable on
 * plain HTTP and the browser's own error for that is unhelpful. The file picker
 * is the fallback for desktop and for phones where the native camera app takes
 * the better shot.
 */
export function PhotoCapture({
  capture,
  onCapture,
  disabled = false,
  facingMode = "user",
  label = "Foto Selfie Kehadiran",
  pendingLabel = "Wajib sebelum absen",
  hint = "Aktifkan kamera untuk mengambil selfie. Foto dikompres di perangkat sebelum dikirim, dan tetap aman bila sinyal hilang.",
  allowUpload = false,
}: PhotoCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [isLive, setIsLive] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Resolved after mount so the server render and first client render agree.
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setSupported(isCameraSupported());
  }, []);

  const closeCamera = useCallback(() => {
    stopCamera(streamRef.current);
    streamRef.current = null;
    setIsLive(false);
  }, []);

  // Attach the stream once the preview element is actually mounted.
  useEffect(() => {
    if (!isLive) return;

    const video = videoRef.current;
    const stream = streamRef.current;

    if (!video || !stream) return;

    video.srcObject = stream;
    void video.play().catch(() => undefined);
  }, [isLive]);

  // Never leave the camera light on after the screen unmounts.
  useEffect(() => closeCamera, [closeCamera]);

  async function openCamera() {
    setError(null);
    setIsBusy(true);

    try {
      if (!isCameraSupported()) {
        throw new Error("Kamera tidak tersedia pada perangkat/browser ini.");
      }

      if (typeof window !== "undefined" && !window.isSecureContext) {
        throw new Error(
          "Kamera hanya dapat diakses lewat HTTPS atau localhost. Minta admin membuka halaman ini dengan HTTPS.",
        );
      }

      const stream = await startCamera(facingMode);

      stopCamera(streamRef.current);
      streamRef.current = stream;
      setIsLive(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal membuka kamera.");
    } finally {
      setIsBusy(false);
    }
  }

  async function takePhoto() {
    const video = videoRef.current;

    if (!video) return;

    setError(null);
    setIsBusy(true);

    try {
      const result = await captureVideoFrame(video);

      onCapture(result);
      closeCamera();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal mengambil foto.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    // Reset immediately so picking the same file twice still fires a change.
    event.target.value = "";

    if (!file) return;

    setError(null);
    setIsBusy(true);

    try {
      const result = await imageFileToCapture(file);

      closeCamera();
      onCapture(result);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Gagal memuat berkas gambar.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function retake() {
    onCapture(null);
    void openCamera();
  }

  function remove() {
    onCapture(null);
    closeCamera();
    setError(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-600 dark:text-slate-300">
          {label}
        </p>
        {capture ? (
          <Badge variant="success">
            <Lock className="h-3 w-3" />
            {capture.width}×{capture.height} · ±{capture.approxKilobytes} kB
          </Badge>
        ) : (
          <Badge variant="glass">{pendingLabel}</Badge>
        )}
      </div>

      <div className="relative w-full max-w-[280px] sm:max-w-xs mx-auto aspect-square rounded-2xl overflow-hidden border-2 border-primary/20 bg-black shadow-inner sm:aspect-[4/3]">
        {capture ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL preview, not routed through the image optimiser
          <img
            src={capture.dataUrl}
            alt="Pratinjau foto"
            className="h-full w-full object-cover"
          />
        ) : isLive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10">
              <Camera className="h-6 w-6 text-slate-300" />
            </span>
            <p className="w-full text-xs leading-relaxed text-slate-300">
              {hint}
            </p>
          </div>
        )}

        {isBusy ? (
          <div className="absolute inset-0 grid place-items-center bg-slate-950/50 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="flex items-start gap-2 rounded-2xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px] leading-relaxed text-red-700 dark:text-red-200">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      {!supported && !allowUpload ? (
        <p className="flex items-start gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-200">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Browser ini tidak mendukung akses kamera. Gunakan Chrome, Edge, atau
          Safari versi terbaru.
        </p>
      ) : null}

      <div className="w-full max-w-[280px] sm:max-w-xs mx-auto mt-2 flex flex-wrap gap-2">
        {capture ? (
          <>
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={retake}
              disabled={disabled || isBusy}
              className="text-slate-900 dark:text-white"
            >
              <RefreshCw className="h-4 w-4" />
              Ambil Ulang
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={remove}
              disabled={disabled || isBusy}
            >
              <Trash2 className="h-4 w-4" />
              Hapus
            </Button>
          </>
        ) : isLive ? (
          <>
            <Button
              type="button"
              size="sm"
              onClick={() => void takePhoto()}
              disabled={disabled || isBusy}
            >
              <Camera className="h-4 w-4" />
              Jepret Foto
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={closeCamera}
              disabled={disabled || isBusy}
            >
              Tutup Kamera
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={() => void openCamera()}
              disabled={disabled || isBusy || !supported}
              className="text-slate-900 dark:text-white"
            >
              <Camera className="h-4 w-4" />
              Buka Kamera
            </Button>
            {allowUpload ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fileRef.current?.click()}
                disabled={disabled || isBusy}
              >
                <ImagePlus className="h-4 w-4" />
                Unggah Foto
              </Button>
            ) : null}
          </>
        )}
      </div>

      {allowUpload ? (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture={facingMode === "environment" ? "environment" : undefined}
          onChange={(event) => void handleFile(event)}
          className="hidden"
        />
      ) : null}
    </div>
  );
}

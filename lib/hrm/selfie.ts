/**
 * Camera lifecycle for attendance and portfolio capture.
 *
 * The pixel pipeline (downscale, JPEG encode, file import, data-URL → Blob)
 * lives in `lib/media/image.ts` so the supply chain can reuse it without
 * depending on HRM. This module keeps the parts that are camera-specific, and
 * re-exports the shared helpers so existing HRM imports keep working.
 */

import {
  captureVideoFrame,
  dataUrlToBlob,
  imageFileToCapture,
  DEFAULT_CAPTURE,
  type CaptureOptions,
  type ImageCapture,
} from "@/lib/media/image";

/** A captured selfie is just an image capture; the name is kept for call sites. */
export type SelfieCapture = ImageCapture;

export type { CaptureOptions };

export { DEFAULT_CAPTURE, dataUrlToBlob, imageFileToCapture };

export function isCameraSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices !== "undefined" &&
    typeof navigator.mediaDevices.getUserMedia === "function"
  );
}

export function isSecureContextRequired(): boolean {
  return typeof window !== "undefined" && !window.isSecureContext;
}

/** Opens the front camera by default — this is a selfie, not a site photo. */
export async function startCamera(
  facingMode: "user" | "environment" = "user",
): Promise<MediaStream> {
  if (!isCameraSupported()) {
    throw new Error(
      "Kamera tidak tersedia. Buka halaman ini lewat HTTPS atau localhost.",
    );
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode,
        width: { ideal: 1280 },
        height: { ideal: 960 },
      },
      audio: false,
    });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : "";

    if (name === "NotAllowedError" || name === "SecurityError") {
      throw new Error(
        "Akses kamera ditolak. Izinkan kamera di pengaturan browser lalu coba lagi.",
      );
    }

    if (name === "NotFoundError" || name === "OverconstrainedError") {
      throw new Error("Kamera tidak ditemukan pada perangkat ini.");
    }

    throw new Error(
      error instanceof Error ? error.message : "Gagal membuka kamera.",
    );
  }
}

export function stopCamera(stream: MediaStream | null): void {
  if (!stream) return;

  for (const track of stream.getTracks()) {
    track.stop();
  }
}

/** Grabs the current video frame, scaled down and JPEG encoded. */
export async function captureSelfie(
  video: HTMLVideoElement,
  options: CaptureOptions = {},
): Promise<SelfieCapture> {
  return captureVideoFrame(video, options);
}

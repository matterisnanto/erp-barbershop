/**
 * Shared browser image pipeline.
 *
 * One canvas downscale serves every photo the app captures — attendance
 * selfies, customer haircut results and RTV damage evidence — so all of them
 * land around 60–120 kB. That matters twice: the Supabase Storage buckets cap
 * objects at 5 MB, and a photo may have to sit in IndexedDB while offline.
 *
 * Nothing here touches the DOM at import time, so the module is safe to import
 * from a component that renders on the server.
 */

export interface ImageCapture {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
  approxKilobytes: number;
}

export interface CaptureOptions {
  /** Longest edge of the stored image. */
  maxWidth?: number;
  /** JPEG quality, 0–1. */
  quality?: number;
}

export const DEFAULT_CAPTURE: Required<CaptureOptions> = {
  maxWidth: 720,
  quality: 0.75,
};

function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Gagal mengubah gambar menjadi berkas."));
        }
      },
      "image/jpeg",
      quality,
    );
  });
}

/**
 * Shared downscale + JPEG encode. Every capture path ends here, so an uploaded
 * RTV photo and an attendance selfie are byte-for-byte the same shape
 * downstream.
 */
export async function toCapture(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  options: CaptureOptions = {},
): Promise<ImageCapture> {
  const { maxWidth, quality } = { ...DEFAULT_CAPTURE, ...options };

  if (sourceWidth === 0 || sourceHeight === 0) {
    throw new Error("Gambar belum siap. Tunggu pratinjau muncul lalu coba lagi.");
  }

  const scale = Math.min(1, maxWidth / sourceWidth);
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas tidak didukung pada browser ini.");
  }

  context.drawImage(source, 0, 0, width, height);

  const blob = await canvasToBlob(canvas, quality);
  const dataUrl = canvas.toDataURL("image/jpeg", quality);

  return {
    dataUrl,
    blob,
    width,
    height,
    approxKilobytes: Math.round(blob.size / 1024),
  };
}

/** Grabs the current video frame, scaled down and JPEG encoded. */
export async function captureVideoFrame(
  video: HTMLVideoElement,
  options: CaptureOptions = {},
): Promise<ImageCapture> {
  return toCapture(video, video.videoWidth, video.videoHeight, options);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Berkas gambar tidak dapat dibaca."));
      }
    };

    reader.onerror = () => reject(new Error("Berkas gambar tidak dapat dibaca."));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Format gambar tidak dikenali."));
    image.src = dataUrl;
  });
}

/**
 * Turns a file from the device's camera or gallery into a capture.
 *
 * Useful on a phone, where the native camera app produces a better photo than
 * an in-page preview, and on desktop where there is no camera at all.
 */
export async function imageFileToCapture(
  file: File,
  options: CaptureOptions = {},
): Promise<ImageCapture> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Berkas harus berupa gambar (JPG/PNG/WebP).");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);

  return toCapture(image, image.naturalWidth, image.naturalHeight, options);
}

/** Turns a stored data URL back into a blob so it can be uploaded later. */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, encoded] = dataUrl.split(",");

  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";

  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mime });
}

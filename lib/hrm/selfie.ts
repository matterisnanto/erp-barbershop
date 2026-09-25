/**
 * Camera and photo capture for attendance selfies and customer haircut photos.
 *
 * Everything funnels through one canvas downscale so an image lands around
 * 60–120 kB. That matters twice: Supabase Storage limits, and IndexedDB when the
 * photo has to wait out an offline shift.
 *
 * Two entry points produce the same `SelfieCapture`: `captureSelfie()` grabs a
 * live video frame, and `imageFileToCapture()` takes a file the barber already
 * shot with the device camera app.
 */

export interface SelfieCapture {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
  approxKilobytes: number;
}

export interface CaptureOptions {
  /** Longest edge of the stored image. */
  maxWidth?: number;
  quality?: number;
}

export const DEFAULT_CAPTURE: Required<CaptureOptions> = {
  maxWidth: 720,
  quality: 0.75,
};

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
 * Shared downscale + JPEG encode. Both capture paths end here so a selfie and
 * an uploaded haircut photo are byte-for-byte the same shape downstream.
 */
async function toCapture(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  options: CaptureOptions,
): Promise<SelfieCapture> {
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
export async function captureSelfie(
  video: HTMLVideoElement,
  options: CaptureOptions = {},
): Promise<SelfieCapture> {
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
 * Turns a file from the device's camera/gallery into the same capture shape.
 * Useful on a phone where the native camera app produces a better photo than
 * an in-page preview, and on desktop where there is no camera at all.
 */
export async function imageFileToCapture(
  file: File,
  options: CaptureOptions = {},
): Promise<SelfieCapture> {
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

import type { MetadataRoute } from "next";

/**
 * PWA manifest. The POS is the install target because that is the screen
 * cashiers keep open all shift.
 *
 * Icons are SVG: Chrome accepts `sizes: "any"` for installability. Drop
 * 192/512 PNG versions into `public/icons/` and add them here if you need to
 * support older installers.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BarberX ERP — POS & Manajemen Barbershop",
    short_name: "BarberX",
    description:
      "Kasir offline-first, stok multi-cabang, komisi barber, dan laporan keuangan dalam satu sistem barbershop.",
    start_url: "/pos",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#090d16",
    theme_color: "#0f172a",
    lang: "id",
    categories: ["business", "productivity", "finance"],
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "POS Kasir",
        short_name: "POS",
        description: "Buka kasir offline-first",
        url: "/pos",
      },
      {
        name: "Dashboard BI",
        short_name: "Dashboard",
        description: "Ringkasan performa cabang",
        url: "/",
      },
    ],
  };
}

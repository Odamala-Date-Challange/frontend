import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Date Challange '26 | Odamala Mahallu",
    short_name: "Date Challange",
    description: "Challenge booking and control panel for Odamala Mahallu.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF8ED",
    theme_color: "#D14309",
    icons: [
      { src: "/icons/app-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/app-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}

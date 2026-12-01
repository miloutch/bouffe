import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bouffe",
    short_name: "Bouffe",
    description: "Nos recettes, nos idées du soir et nos courses anti-gaspi.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f0",
    theme_color: "#ffffff",
    lang: "fr",
    // « Partager → Bouffe » sur Android. (Sur iPhone, c'est le raccourci iOS qui s'en charge.)
    share_target: {
      action: "/ajouter",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    },
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

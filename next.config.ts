import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Numéro de version, figé à chaque déploiement : l'appli le compare à celui du serveur
  // pour savoir s'il y a une mise à jour (voir components/AppUpdater.tsx).
  env: { BUILD_ID: process.env.VERCEL_DEPLOYMENT_ID || String(Date.now()) },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

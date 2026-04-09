import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "./",                                 // Prevents broken paths on Amazon S3
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: { enabled: true },
      workbox: {
        globPatterns: ["**/*.{js,css,html}"],
      },
      manifest: {
        name: "DineIQ",
        short_name: "DineIQ",
        theme_color: "#E23744",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "./",                      // Prevents broken paths on Amazon S3
        icons: [
          {
            src: "./icons/icon-192x192.png",  // Prevents broken paths on Amazon S3
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "./icons/icon-512x512.png",  // Prevents broken paths on Amazon S3
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

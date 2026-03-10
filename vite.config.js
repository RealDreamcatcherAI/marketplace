import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    outDir: "dist",
    // Output as marketplace.html so you can drop it into your site
    rollupOptions: {
      input: "index.html",
    },
  },
  define: {
    // Make env vars available at build time
    "import.meta.env.VITE_HELIUS_KEY": JSON.stringify(process.env.VITE_HELIUS_KEY || ""),
    "import.meta.env.VITE_AUCTION_HOUSE": JSON.stringify(process.env.VITE_AUCTION_HOUSE || ""),
  },
});

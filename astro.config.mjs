// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://akshayxcode.com",
  trailingSlash: "never",
  build: { format: "file" },
  markdown: {
    shikiConfig: {
      theme: "github-light",
      wrap: false,
    },
  },
});

// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://akshayxcode.com",
  trailingSlash: "never",
  build: { format: "file" },
  markdown: {
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      wrap: false,
    },
  },
});

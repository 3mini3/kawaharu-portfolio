import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
export default defineConfig({
  site: "https://kawaharu.dev",
  build: { inlineStylesheets: "always" },
  markdown: { processor: unified({ smartypants: false }) },
  integrations: [react()],
});

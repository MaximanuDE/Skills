// astro.config.mjs
import node from "@astrojs/node";
import { defineConfig, memoryCache, envField } from "astro/config";

export default defineConfig({
  adapter: node({ mode: "standalone" }),
   env: {
    schema: {
      API_KEY: envField.string({ context: "server", access: "secret" }),
      SITE_NAME: envField.string({ context: "client", access: "public", default: "Demo" }),
    },
  },
  cache: { provider: memoryCache() },
  routeRules: { "/blog/[...path]": { maxAge: 300, swr: 60 } },
});

import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: ({ browser, command, mode, manifestVersion }) => {
    return {
      manifest_version: 3,
      name: "Amazon Product Scraper",
      description: "Amazon page se product details extract karta hai",
      version: "1.0.0",
      permissions: ["activeTab", "storage", "contextMenus"],
      host_permissions: [
        "*://*.amazon.com/*",
        "*://*.amazon.in/*",
        "*://*.amazon.co.uk/*",
      ],
    };
  },
});

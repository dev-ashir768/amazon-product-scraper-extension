export default defineBackground(() => {
  console.log("Hello background!", { id: browser.runtime.id });

  // Create Context Menus
  // Using Promise to ensure sequence
  const createMenus = () => {
    browser.contextMenus.create({
      id: "amazon-scraper-parent",
      title: "Amazon Data Scraper",
      contexts: ["page"],
      documentUrlPatterns: [
        "*://*.amazon.com/*",
        "*://*.amazon.in/*",
        "*://*.amazon.co.uk/*",
      ],
    });

    browser.contextMenus.create({
      id: "copy-all",
      parentId: "amazon-scraper-parent",
      title: "Copy All Data (JSON)",
      contexts: ["page"],
    });

    browser.contextMenus.create({
      id: "copy-images",
      parentId: "amazon-scraper-parent",
      title: "Copy Images Only",
      contexts: ["page"],
    });

    browser.contextMenus.create({
      id: "copy-desc",
      parentId: "amazon-scraper-parent",
      title: "Copy Description Only",
      contexts: ["page"],
    });
  };

  browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus.removeAll().then(createMenus);
  });

  // Handle Menu Clicks
  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    if (tab?.id) {
      try {
        await browser.tabs.sendMessage(tab.id, { action: info.menuItemId });
      } catch (err) {
        console.error("Error sending message to content script:", err);
      }
    }
  });
});

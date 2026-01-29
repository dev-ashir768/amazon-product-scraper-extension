import * as cheerio from "cheerio";

interface ProductDetails {
  title: string;
  price: string;
  currency: string;
  brand: string;
  mainImage: string;
  galleryImages: string[];
  variations: {
    type: string;
    options: string[];
  }[];
  aboutItem: string[];
  specifications: Record<string, string>;
  description: string;
}

export default defineContentScript({
  matches: ["*://*.amazon.com/*", "*://*.amazon.in/*", "*://*.amazon.co.uk/*"],
  main() {
    console.log(
      "Amazon Product Scraper: Starting extraction With Variations...",
    );

    // Helper: Sleep
    const sleep = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));

    // Helper: Wait for Amazon to update content (naive check)
    // We check for a spinner or wait for the price/image to theoretically settle
    const waitForUpdate = async () => {
      // Amazon often shows a spinner or dims the content
      // This is heuristic. A simple sleep might be safer for MVP.
      // Let's do a basic sleep + check for loading spinners.
      await sleep(500); // Wait for click to register
      let attempts = 0;
      while (attempts < 20) {
        // Max 10 seconds
        const spinner = document.querySelector(
          ".a-spinner-small, .loading-spinner",
        );
        if (spinner && window.getComputedStyle(spinner).display !== "none") {
          console.log("Waiting for spinner...");
          await sleep(500);
          attempts++;
        } else {
          break;
        }
      }
      await sleep(1500); // Extra buffer for DOM updates (price/images) to finish rendering
    };

    // Function to extract details (Synchronous snap of current state)
    const extractProductDetails = (): ProductDetails => {
      const html = document.documentElement.outerHTML;
      const $ = cheerio.load(html);

      // 1. Basic Info
      const title = $("#productTitle").text().trim();

      // Price: Try different selectors
      let price = $(".a-price .a-offscreen").first().text().trim();
      if (!price) {
        price = $("#priceblock_ourprice").text().trim();
      }
      if (!price) {
        price = $("#priceblock_dealprice").text().trim();
      }

      // Brand
      const brand =
        $("#bylineInfo").text().trim() ||
        $("#brandingLink").text().trim() ||
        $(".po-brand .a-span9").text().trim();

      // 2. Images
      let mainImage = "";
      let galleryImages: string[] = [];

      // Try to get high-res images from the dynamic image data
      const landingImage = $("#landingImage");
      const dynamicImageData = landingImage.attr("data-a-dynamic-image");

      if (dynamicImageData) {
        try {
          const imagesObj = JSON.parse(dynamicImageData);
          const imageUrls = Object.keys(imagesObj);
          if (imageUrls.length > 0) {
            mainImage = imageUrls[0]; // First one is usually main
            galleryImages = imageUrls;
          }
        } catch (e) {
          console.error("Error parsing image data", e);
          mainImage = landingImage.attr("src") || "";
        }
      } else {
        mainImage = landingImage.attr("src") || "";
        // Fallback gallery
        $("#altImages li.item img").each((_, el) => {
          const src = $(el).attr("src");
          if (src)
            galleryImages.push(
              src.replace(/_S[A-Z0-9]+_\.jpg$/, "_AC_SL1500_.jpg"),
            ); // Attempt to get higher res
        });
      }

      // 3. Variations (Metadata only, not content)
      // This is now just for informational purposes in the object,
      // but the real work is physically clicking them below.
      const variations: { type: string; options: string[] }[] = [];
      $('div[id^="variation_"]').each((_, el) => {
        const id = $(el).attr("id");
        let type = $(el)
          .find("label, .a-form-label")
          .text()
          .replace(":", "")
          .trim();
        if (!type && id) {
          const parts = id.split("_");
          if (parts.length > 1) type = parts[1];
        }

        const blockOptions: string[] = [];
        $(el)
          .find("ul li")
          .each((_, item) => {
            const txt =
              $(item).attr("title") ||
              $(item).find("img").attr("alt") ||
              $(item).text().trim();
            if (txt) blockOptions.push(txt);
          });

        if (type && blockOptions.length > 0) {
          variations.push({ type, options: [...new Set(blockOptions)] });
        }
      });

      // 4. About Item (Bullets)
      const aboutItem: string[] = [];
      $("#feature-bullets li span.a-list-item").each((_, el) => {
        const text = $(el).text().trim();
        if (text) aboutItem.push(text);
      });

      // 5. Specifications
      const specifications: Record<string, string> = {};
      $("#productOverview_feature_div tr").each((_, el) => {
        const key = $(el).find("td:first-child span").text().trim();
        const value = $(el).find("td:last-child span").text().trim();
        if (key && value) {
          specifications[key] = value;
        }
      });

      // 6. Description
      const description = $("#productDescription").text().trim();

      return {
        title,
        price,
        currency: price.replace(/[0-9.,]/g, "").trim(), // Rough extraction
        brand,
        mainImage,
        galleryImages,
        variations,
        aboutItem,
        specifications,
        description,
      };
    };

    // --- VARIATION SCRAPER ---
    const scrapeVariations = async (): Promise<ProductDetails[]> => {
      const results: ProductDetails[] = [];

      // 1. Identify interactive elements for the primary variation dimension
      // Expanded selectors to catch more Amazon variations layouts
      const possibleContainers = [
        // Standard ID based
        "#variation_color_name ul li",
        "#variation_style_name ul li",
        "#variation_size_name ul li",
        "#variation_pattern_name ul li",
        // Generic Twister classes
        ".twister-variation-group ul li",
        // Broad search for any swatch-like list
        'ul[data-action="a-button-group"] li',
        // Fallback for some layouts where li has class 'swatch-list-item-text'
        "li.swatch-list-item-text",
        // If the above fail, look for the specific color buttons directly
        'li[id^="color_name_"]',
        'li[id^="style_name_"]',
      ];

      let targetElements: NodeListOf<Element> | null = null;
      let containerName = "";

      for (const selector of possibleContainers) {
        const temp = document.querySelectorAll(selector);
        // Need >1 items to be a variation choice.
        if (temp && temp.length > 1) {
          targetElements = temp;
          containerName = selector;
          console.log(
            `Found variation candidates: ${selector} (${temp.length} items)`,
          );
          break; // Stop at the first valid dimension (e.g. Color)
        }
      }

      if (!targetElements || targetElements.length === 0) {
        console.log(
          "No variations found to iterate. Extracting single product.",
        );
        return [extractProductDetails()];
      }

      console.log(
        `Starting iteration over ${targetElements.length} variations...`,
      );
      const confirmMsg = confirm(
        `Found ${targetElements.length} variations to scrape. This will take a few seconds provided you don't touch the page. Continue?`,
      );
      if (!confirmMsg) return [extractProductDetails()];

      // Helper to get clickable element
      const getClickable = (li: Element) => {
        return li.querySelector("button") || li.querySelector("a") || li;
      };

      // Iterate
      for (let i = 0; i < targetElements.length; i++) {
        try {
          // Re-select to be safe
          const freshList = document.querySelectorAll(containerName);
          const el = freshList[i];
          if (!el) continue;

          const clickable = getClickable(el) as HTMLElement;

          // Skip if already selected?
          // (Optional optimization, but sometimes safe to click anyway to ensure state)

          // Click
          console.log(`Clicking variation ${i + 1}...`);
          clickable.click();

          // Wait
          await waitForUpdate();

          // Extract
          const data = extractProductDetails();
          results.push(data);
        } catch (err) {
          console.error(`Error scraping variation ${i}`, err);
        }
      }

      return results;
    };

    // Listen for messages from background script
    browser.runtime.onMessage.addListener(
      (message: { action: string }, sender, sendResponse) => {
        // added sendResponse for async if needed
        console.log("Message received:", message);

        // We need to handle this async now
        (async () => {
          try {
            let clipboardText = "";

            if (message.action === "copy-all") {
              // Determine if we need to scrape variations
              const allData = await scrapeVariations();
              clipboardText = JSON.stringify(allData, null, 2);
            } else {
              // Single synchronous fallback for other actions
              const data = extractProductDetails();
              if (message.action === "copy-images") {
                clipboardText = `Main Image: ${data.mainImage}\n\nGallery:\n${data.galleryImages.join("\n")}`;
              } else if (message.action === "copy-desc") {
                clipboardText = data.description;
              }
            }

            if (clipboardText) {
              navigator.clipboard
                .writeText(clipboardText)
                .then(() => {
                  alert(
                    `✅ Copied ${clipboardText.length > 5000 ? "lots of data" : "data"} to clipboard!`,
                  );
                })
                .catch((err) => {
                  console.warn(
                    "Navigator clipboard failed, trying fallback...",
                    err,
                  );
                  const textArea = document.createElement("textarea");
                  textArea.value = clipboardText;
                  document.body.appendChild(textArea);
                  textArea.focus();
                  textArea.select();
                  try {
                    document.execCommand("copy");
                    alert("✅ Data copied via fallback!");
                  } catch (fallbackErr) {
                    console.error("Fallback failed", fallbackErr);
                    alert("❌ Failed to copy to clipboard.");
                  }
                  document.body.removeChild(textArea);
                });
            }
          } catch (err) {
            console.error("Action failed:", err);
            alert("❌ Failed to process/copy data: " + err);
          }
        })();

        return true; // Keep channel open for async
      },
    );
  },
});

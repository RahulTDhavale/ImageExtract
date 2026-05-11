function extractImagesFromPage() {
    const images = Array.from(document.images).map(img => img.src);
  
    const lazyImages = Array.from(document.querySelectorAll('img[data-src], img[data-original]'))
      .map(img => img.dataset.src || img.dataset.original);
  
    const cssImages = Array.from(document.querySelectorAll('[style*="background-image"]'))
      .map(el => {
        const match = el.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/i);
        return match ? match[1] : null;
      });
  
    // Combine and filter valid URLs
    const allImages = [...images, ...lazyImages, ...cssImages];
  
    return allImages.filter(url => {
      try {
        return Boolean(new URL(url));
      } catch {
        return false;
      }
    });
  }
  
  // Send to background or another part of the extension
  const imageUrls = [...new Set(extractImagesFromPage())];
  chrome.runtime.sendMessage({ action: "imageData", urls: imageUrls });
  
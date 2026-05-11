let sourceTabId = null;

chrome.action.onClicked.addListener(async (tab) => {
  sourceTabId = tab.id;
  
  try {
    // First inject the content script
    await chrome.scripting.executeScript({
      target: {tabId: tab.id},
      files: ['content.js']
    });

    // Then open the extract page
    await chrome.tabs.create({
      url: chrome.runtime.getURL("extract.html"),
      active: true
    });
    
    // Store the tab ID for later use
    await chrome.storage.local.set({ sourceTabId: tab.id });
  } catch (error) {
    console.error("Error:", error);
  }
});

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "imageData") {
    chrome.storage.local.set({ imageUrls: message.urls });
  }
});
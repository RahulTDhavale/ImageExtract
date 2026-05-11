// DOM Elements
const outputEl = document.getElementById('output');
const filterInputEl = document.getElementById('filterInput');
const refreshBtnEl = document.getElementById('refreshBtn');
const copyAllBtnEl = document.getElementById('copyAllBtn');
const loadingIndicatorEl = document.getElementById('loadingIndicator');
const emptyStateEl = document.getElementById('emptyState');
const errorStateEl = document.getElementById('errorState');
const errorMessageEl = document.getElementById('errorMessage');
const retryBtnEl = document.getElementById('retryBtn');
const totalCountEl = document.getElementById('totalCount');
const filteredCountEl = document.getElementById('filteredCount');

// State
let allImageLinks = [];
let currentFilter = '';

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
  setupEventListeners();
  await extractImageLinks();
}

function setupEventListeners() {
  filterInputEl.addEventListener('input', handleFilterInput);
  refreshBtnEl.addEventListener('click', handleRefresh);
  copyAllBtnEl.addEventListener('click', handleCopyAll);
  retryBtnEl.addEventListener('click', handleRetry);
}

async function extractImageLinks() {
  showLoading();
  hideError();
  hideEmptyState();
  clearOutput();

  try {
    // Get both the tab ID and image URLs from storage
    const { sourceTabId, imageUrls } = await chrome.storage.local.get(['sourceTabId', 'imageUrls']);
    
    if (!sourceTabId || !imageUrls) {
      throw new Error('No image data found');
    }

    allImageLinks = [...new Set(imageUrls)].filter(url => isValidUrl(url));
    totalCountEl.textContent = allImageLinks.length;

    if (allImageLinks.length === 0) {
      showEmptyState();
    } else {
      displayLinks(allImageLinks);
    }
  } catch (error) {
    console.error('Error extracting images:', error);
    showError(error.message || 'Failed to extract images');
  } finally {
    hideLoading();
  }
}

function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function displayLinks(links, filter = '') {
  clearOutput();
  currentFilter = filter.toLowerCase();
  
  const filteredLinks = links.filter(link => 
    link.toLowerCase().includes(currentFilter)
  );
  
  filteredCountEl.textContent = filteredLinks.length;

  if (filteredLinks.length === 0) {
    showEmptyState();
    return;
  }

  filteredLinks.forEach(link => {
    const card = createLinkCard(link);
    outputEl.appendChild(card);
  });
}

function createLinkCard(url) {
  const card = document.createElement('div');
  card.className = 'link-card';
  
  // Create image preview
  const imgPreview = document.createElement('img');
  imgPreview.className = 'link-preview';
  imgPreview.src = url;
  imgPreview.onerror = () => {
    imgPreview.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f5f5f5"/><text x="50" y="50" font-family="Arial" font-size="10" text-anchor="middle" fill="%23666">Image not available</text></svg>';
  };
  
  // Create URL display with highlighting
  const urlDisplay = document.createElement('div');
  urlDisplay.className = 'link-url';
  
  if (currentFilter && url.toLowerCase().includes(currentFilter)) {
    const parts = url.split(new RegExp(`(${escapeRegExp(currentFilter)})`, 'i'));
    urlDisplay.innerHTML = parts.map(part => 
      part.toLowerCase() === currentFilter 
        ? `<span class="highlight">${part}</span>` 
        : document.createTextNode(part).textContent
    ).join('');
  } else {
    urlDisplay.textContent = url;
  }
  
  // Create action buttons
  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'link-actions';
  
  const copyBtn = document.createElement('button');
  copyBtn.innerHTML = '<i class="far fa-copy"></i> Copy';
  copyBtn.addEventListener('click', () => copyToClipboard(url));
  
  const openBtn = document.createElement('button');
  openBtn.innerHTML = '<i class="fas fa-external-link-alt"></i> Open';
  openBtn.addEventListener('click', () => window.open(url, '_blank'));
  
  actionsDiv.appendChild(copyBtn);
  actionsDiv.appendChild(openBtn);
  
  // Assemble the card
  card.appendChild(imgPreview);
  card.appendChild(urlDisplay);
  card.appendChild(actionsDiv);
  
  return card;
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function handleFilterInput(e) {
  const filter = e.target.value;
  displayLinks(allImageLinks, filter);
}

async function handleRefresh() {
  await extractImageLinks();
  if (filterInputEl.value) {
    displayLinks(allImageLinks, filterInputEl.value);
  }
}

async function handleCopyAll() {
  const linksToCopy = currentFilter 
    ? allImageLinks.filter(link => link.toLowerCase().includes(currentFilter))
    : allImageLinks;
  
  if (linksToCopy.length === 0) {
    showToast('No links to copy');
    return;
  }
  
  const textToCopy = linksToCopy.join('\n');
  await copyToClipboard(textToCopy);
  showToast(`Copied ${linksToCopy.length} links to clipboard`);
}

async function handleRetry() {
  await extractImageLinks();
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Failed to copy:', error);
    // Fallback for browsers that don't support clipboard API
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  }
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('show');
  }, 10);
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 300);
  }, 3000);
}

// UI State Management
function showLoading() {
  loadingIndicatorEl.classList.remove('hidden');
  outputEl.classList.add('hidden');
}

function hideLoading() {
  loadingIndicatorEl.classList.add('hidden');
  outputEl.classList.remove('hidden');
}

function showError(message) {
  errorMessageEl.textContent = message;
  errorStateEl.classList.remove('hidden');
  outputEl.classList.add('hidden');
}

function hideError() {
  errorStateEl.classList.add('hidden');
}

function showEmptyState() {
  emptyStateEl.classList.remove('hidden');
  outputEl.classList.add('hidden');
}

function hideEmptyState() {
  emptyStateEl.classList.add('hidden');
}

function clearOutput() {
  outputEl.innerHTML = '';
}
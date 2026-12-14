const VOLTRA_FAVICON_DATA_URI =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 28 28" fill="none"><rect width="28" height="28" rx="7" fill="#111827"/><rect x="0.75" y="0.75" width="26.5" height="26.5" rx="6.25" stroke="#3B82F6" stroke-opacity="0.45" stroke-width="1.5"/><path d="M7 14.5H10.2L12.1 9.5L15.1 18.5L17.4 12.2L19.1 14.5H21" stroke="#06B6D4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="21.5" cy="14.5" r="1.4" fill="#3B82F6"/></svg>'
  );

let brandingInstalled = false;

export function formatVOLTRATitle(currentTitle: string): string {
  const trimmed = currentTitle.trim();
  if (!trimmed || /^medusa$/i.test(trimmed)) {
    return "VOLTRA";
  }
  if (/\s[-–|]\s*Medusa$/i.test(trimmed)) {
    return trimmed.replace(/\s[-–|]\s*Medusa$/i, " - VOLTRA");
  }
  return trimmed;
}

export function applyVOLTRATitleAndFavicon(): void {
  if (typeof document === "undefined") {
    return;
  }

  const nextTitle = formatVOLTRATitle(document.title);
  if (nextTitle !== document.title) {
    document.title = nextTitle;
  }

  const existingIcons = Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]')
  );

  if (existingIcons.length === 0) {
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.href = VOLTRA_FAVICON_DATA_URI;
    document.head.appendChild(link);
  } else {
    for (const link of existingIcons) {
      if (link.href !== VOLTRA_FAVICON_DATA_URI) {
        link.type = "image/svg+xml";
        link.href = VOLTRA_FAVICON_DATA_URI;
      }
    }
  }
}

export function installVOLTRAAdminBranding(): void {
  if (typeof document === "undefined") {
    return;
  }

  applyVOLTRATitleAndFavicon();

  if (brandingInstalled) {
    return;
  }
  brandingInstalled = true;

  if (!document.querySelector("title")) {
    const titleEl = document.createElement("title");
    document.head.appendChild(titleEl);
  }

  // Observe document.head rather than a single <title> ref so route title
  // replacements and text updates by descendant pages are caught immediately.
  const observer = new MutationObserver(() => {
    applyVOLTRATitleAndFavicon();
  });

  observer.observe(document.head, {
    childList: true,
    characterData: true,
    subtree: true,
  });

  window.addEventListener("popstate", applyVOLTRATitleAndFavicon);
}

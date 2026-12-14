const VOLTRA_FAVICON_DATA_URI =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="14" fill="#000000"/><rect x="1.5" y="1.5" width="61" height="61" rx="12.5" stroke="#00E5FF" stroke-opacity="0.55" stroke-width="3"/><path d="M12 16H27L34 40L49 16H56L37 51H23L15 23L9 16H12Z" fill="#00E5FF"/></svg>'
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

const VOLTRA_TOP_BADGE_ATTR = "data-voltra-top-badge";

export function ensureSidebarTopBrand(): void {
  if (typeof document === "undefined") {
    return;
  }
  const stickyHeader = document.querySelector<HTMLElement>(
    "aside > div > div.sticky"
  );
  if (!stickyHeader) {
    return;
  }
  if (stickyHeader.querySelector(`[${VOLTRA_TOP_BADGE_ATTR}="1"]`)) {
    return;
  }

  const wrap = document.createElement("div");
  wrap.setAttribute(VOLTRA_TOP_BADGE_ATTR, "1");
  wrap.style.padding = "10px 12px 2px 12px";

  const link = document.createElement("a");
  link.href = "/app";
  link.setAttribute("data-testid", "sidebar-top-voltra-badge");
  link.setAttribute("aria-label", "VOLTRA Operations Admin Home");
  link.style.display = "flex";
  link.style.alignItems = "center";
  link.style.justifyContent = "space-between";
  link.style.gap = "8px";
  link.style.padding = "7px 10px";
  link.style.borderRadius = "8px";
  link.style.background = "linear-gradient(135deg, #000000 0%, #0A0A0A 100%)";
  link.style.border = "1px solid rgba(0, 229, 255, 0.45)";
  link.style.textDecoration = "none";

  const left = document.createElement("span");
  left.style.display = "inline-flex";
  left.style.alignItems = "center";
  left.style.gap = "7px";

  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svgNs, "path");
  path.setAttribute("d", "M10 15H27L34 39L49 15H56L37 51H23L15 22L8 15H10Z");
  path.setAttribute("fill", "#00E5FF");
  svg.appendChild(path);

  const label = document.createElement("span");
  label.textContent = "VOLTRA";
  label.style.color = "#FFFFFF";
  label.style.fontWeight = "800";
  label.style.fontStyle = "italic";
  label.style.fontSize = "12px";
  label.style.letterSpacing = "0.06em";

  const tag = document.createElement("span");
  tag.textContent = "ADMIN";
  tag.style.color = "#00E5FF";
  tag.style.fontFamily = "ui-monospace, SFMono-Regular, monospace";
  tag.style.fontSize = "9px";
  tag.style.fontWeight = "700";
  tag.style.letterSpacing = "0.1em";

  left.appendChild(svg);
  left.appendChild(label);
  link.appendChild(left);
  link.appendChild(tag);
  wrap.appendChild(link);
  stickyHeader.prepend(wrap);
}

export function installVOLTRAAdminBranding(): void {
  if (typeof document === "undefined") {
    return;
  }

  applyVOLTRATitleAndFavicon();
  ensureSidebarTopBrand();

  if (brandingInstalled) {
    return;
  }
  brandingInstalled = true;

  if (!document.querySelector("title")) {
    const titleEl = document.createElement("title");
    document.head.appendChild(titleEl);
  }

  // Observe document.head + body so route title updates and sidebar mounts stay branded.
  const headObserver = new MutationObserver(() => {
    applyVOLTRATitleAndFavicon();
  });
  headObserver.observe(document.head, {
    childList: true,
    characterData: true,
    subtree: true,
  });

  const bodyObserver = new MutationObserver(() => {
    ensureSidebarTopBrand();
  });
  bodyObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  window.addEventListener("popstate", () => {
    applyVOLTRATitleAndFavicon();
    ensureSidebarTopBrand();
  });
}

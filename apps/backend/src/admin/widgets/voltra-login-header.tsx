import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { installVOLTRAAdminBranding } from "../lib/brand-shell";
import "../styles/admin-brand.css";

const VOLTRALoginHeaderWidget = () => {
  const { i18n } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    installVOLTRAAdminBranding();
    document.title = "VOLTRA Admin";

    const translations = {
      login: {
        title: "Welcome to VOLTRA",
        hint: "Sign in to access your VOLTRA account area",
      },
      resetPassword: {
        title: "Reset VOLTRA Password",
      },
    };

    for (const lng of ["en", "enGB", i18n.language].filter(Boolean)) {
      i18n.addResourceBundle(lng, "translation", translations, true, true);
    }

    // Belt-and-suspenders guard alongside admin-brand.css before first paint.
    const cardRoot = rootRef.current?.parentElement?.parentElement;
    if (cardRoot && cardRoot.children.length >= 3) {
      const avatarSibling = cardRoot.children[0] as HTMLElement | undefined;
      const headingSibling = cardRoot.children[1] as HTMLElement | undefined;
      if (avatarSibling) avatarSibling.style.display = "none";
      if (headingSibling) headingSibling.style.display = "none";
    }
  }, [i18n]);

  return (
    <div ref={rootRef} className="w-full flex flex-col items-center">
      <div
        className="mb-3 flex h-[54px] items-center gap-2.5 rounded-xl border px-4 shadow-sm"
        data-testid="login-voltra-logo"
        style={{
          background: "#000000",
          borderColor: "rgba(0, 229, 255, 0.55)",
        }}
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M10 15H27L34 39L49 15H56L37 51H23L15 22L8 15H10Z"
            fill="#00E5FF"
          />
        </svg>
        <span
          className="text-base font-bold italic tracking-[0.06em]"
          style={{ color: "#00E5FF" }}
        >
          VOLTRA
        </span>
      </div>

      <div className="mb-4 text-center">
        <h1 className="text-lg font-bold tracking-tight text-ui-fg-base">
          Welcome to VOLTRA
        </h1>
        <p className="text-xs text-ui-fg-subtle mt-0.5">
          Sign in to access your VOLTRA account area
        </p>
      </div>

      <div
        className="mb-3 w-full rounded-xl border p-3.5 text-white shadow-sm"
        style={{
          background: "linear-gradient(135deg, #000000 0%, #0A0A0A 60%, #121212 100%)",
          borderColor: "rgba(0, 229, 255, 0.45)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-extrabold italic tracking-tight text-white">
              VOLTRA
            </span>
            <span
              className="font-mono text-[10px] uppercase tracking-[0.14em] font-semibold mt-0.5"
              style={{ color: "#00E5FF" }}
            >
              BUILD. PLAY. DOMINATE. · Admin
            </span>
          </div>
          <span
            className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold"
            style={{
              backgroundColor: "rgba(0, 229, 255, 0.16)",
              color: "#00E5FF",
            }}
          >
            AU
          </span>
        </div>
      </div>
    </div>
  );
};

export const config = defineWidgetConfig({
  zone: "login.before",
  id: "voltra-login-header",
});

export default VOLTRALoginHeaderWidget;

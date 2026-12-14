import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { installCoreWaveAdminBranding } from "../lib/brand-shell";
import "../styles/admin-brand.css";

const CoreWaveLoginHeaderWidget = () => {
  const { i18n } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    installCoreWaveAdminBranding();
    document.title = "CoreWave Commerce Admin";

    const translations = {
      login: {
        title: "Welcome to CoreWave",
        hint: "Sign in to access your CoreWave account area",
      },
      resetPassword: {
        title: "Reset CoreWave Password",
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
        className="mb-3 flex h-[52px] w-[52px] items-center justify-center rounded-xl border shadow-sm"
        style={{
          background:
            "linear-gradient(135deg, #0F172A 0%, #111827 60%, #1E293B 100%)",
          borderColor: "rgba(6, 182, 212, 0.45)",
        }}
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4.5 14.5H8.5L11 8.5L14.5 19.5L17.5 11.8L19.6 14.5H23"
            stroke="#06B6D4"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="23.5" cy="14.5" r="1.6" fill="#3B82F6" />
        </svg>
      </div>

      <div className="mb-4 text-center">
        <h1 className="text-lg font-bold tracking-tight text-ui-fg-base">
          Welcome to CoreWave
        </h1>
        <p className="text-xs text-ui-fg-subtle mt-0.5">
          Sign in to access your CoreWave account area
        </p>
      </div>

      <div
        className="mb-3 w-full rounded-xl border p-3.5 text-white shadow-sm"
        style={{
          background:
            "linear-gradient(135deg, #0F172A 0%, #111827 55%, #1E293B 100%)",
          borderColor: "rgba(6, 182, 212, 0.35)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-tight text-white">
              CoreWave Commerce
            </span>
            <span
              className="font-mono text-[10px] uppercase tracking-[0.14em] font-semibold mt-0.5"
              style={{ color: "#22D3EE" }}
            >
              Operations &amp; Admin Console
            </span>
          </div>
          <span
            className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold"
            style={{
              backgroundColor: "rgba(6, 182, 212, 0.16)",
              color: "#22D3EE",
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
  id: "corewave-login-header",
});

export default CoreWaveLoginHeaderWidget;

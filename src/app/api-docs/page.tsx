








"use client";

import { useEffect, useState } from "react";
import { openapiSpec } from "@/lib/openapi";

export default function ApiDocsPage() {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));

    const CSS_URL = "/swagger-ui/swagger-ui.css";
    if (!document.querySelector(`link[href="${CSS_URL}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = CSS_URL;
      document.head.appendChild(link);
    }

    let cancelled = false;

    const loadScript = (src: string) =>
      new Promise<void>((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error(`Gagal memuat ${src}`));
        document.body.appendChild(s);
      });

    (async () => {
      try {
        await loadScript("/swagger-ui/swagger-ui-bundle.js");
        await loadScript("/swagger-ui/swagger-ui-standalone-preset.js");
        if (cancelled) return;
        // @ts-ignore - global dari bundle swagger-ui
        const SwaggerUIBundle = window.SwaggerUIBundle;
        // @ts-ignore
        const SwaggerUIStandalonePreset = window.SwaggerUIStandalonePreset;
        SwaggerUIBundle({
          spec: openapiSpec,
          dom_id: "#swagger-container",
          deepLinking: true,
          docExpansion: "list",
          tryItOutEnabled: true,
          presets: [
            SwaggerUIBundle.presets.apis,
            SwaggerUIStandalonePreset,
          ],
          layout: "StandaloneLayout",
        });
        setReady(true);
      } catch (e) {
        console.error(e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-3">
          <span className="text-lg font-black tracking-tight text-[#00A7E1]">
            PosBunda
          </span>
          <span className="rounded-full bg-[#00A7E1]/10 px-3 py-1 text-xs font-bold text-[#00A7E1]">
            API Docs
          </span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/api/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-slate-500 hover:text-[#00A7E1] dark:text-slate-400"
          >
            OpenAPI JSON
          </a>
          <button
            onClick={() => setDark((d) => !d)}
            className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {dark ? "Light" : "Dark"}
          </button>
          <a
            href="/"
            className="rounded-full bg-[#00A7E1] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#008BB8]"
          >
            Beranda
          </a>
        </div>
      </div>

      <div id="swagger-container" className={dark ? "swagger-dark" : ""} />

      {!ready && (
        <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Memuat dokumentasi API…
        </div>
      )}

      <style jsx global>{`
        .swagger-dark .swagger-ui {
          filter: invert(1) hue-rotate(180deg);
          background: #0f172a;
        }
        .swagger-dark .swagger-ui .microlight,
        .swagger-dark .swagger-ui .highlight-code,
        .swagger-dark .swagger-ui .model,
        .swagger-dark .swagger-ui table tbody tr td {
          filter: invert(1) hue-rotate(180deg);
        }
      `}</style>
    </div>
  );
}

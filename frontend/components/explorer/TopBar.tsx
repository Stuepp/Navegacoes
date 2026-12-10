"use client";

import Link from "next/link";
import type { Locale, TranslationDict } from "@/lib/i18n";

interface TopBarProps {
  t: TranslationDict;
  locale: Locale;
  onToggleLocale: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  connectionStatus: "connected" | "offline" | "idle";
  projection?: "globe" | "mercator";
  onToggleProjection?: () => void;
  onToggleClassroomMode?: () => void;
  classroomMode?: boolean;
  onToggleCompare?: () => void;
  compareMode?: boolean;
}

export default function TopBar({
  t,
  locale,
  onToggleLocale,
  searchQuery,
  onSearchChange,
  isDrawerOpen,
  onToggleDrawer,
  connectionStatus,
  projection,
  onToggleProjection,
  onToggleClassroomMode,
  classroomMode = false,
  onToggleCompare,
  compareMode = false,
}: TopBarProps) {
  return (
    <header className="pointer-events-none fixed top-3 inset-x-3 z-30 flex flex-wrap items-center justify-between gap-2">
      {/* Left: Drawer Toggle + Brand */}
      <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-slate-950/80 backdrop-blur-md border border-amber-500/20 px-3 py-2 shadow-2xl">
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-expanded={isDrawerOpen}
          aria-label={t.topBar.toggleFilters}
          className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
            isDrawerOpen
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
              : "bg-slate-900/80 text-slate-200 hover:bg-slate-800 border border-slate-700/70"
          }`}
        >
          <span aria-hidden="true">🧭</span>
          <span className="hidden sm:inline">{t.topBar.toggleFilters}</span>
        </button>

        <div className="flex items-center gap-2 pl-1">
          <h1 className="font-serif text-lg sm:text-xl font-bold tracking-wide text-amber-100">
            {t.app.title}
          </h1>
          {connectionStatus === "offline" && (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-medium text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              {t.app.offlineBadge}
            </span>
          )}
        </div>
      </div>

      {/* Center: Quick Search */}
      <div className="pointer-events-auto order-3 w-full sm:order-2 sm:w-72 md:w-80 lg:w-96">
        <div className="relative flex items-center rounded-xl bg-slate-950/80 backdrop-blur-md border border-amber-500/20 shadow-2xl">
          <span
            aria-hidden="true"
            className="pl-3 text-slate-400 text-sm select-none"
          >
            🔍
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.topBar.searchPlaceholder}
            aria-label={t.topBar.searchPlaceholder}
            className="w-full bg-transparent px-2.5 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={t.common.close}
              className="pr-3 text-xs text-slate-400 hover:text-amber-300 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Right: Projection, Locale, Classroom, Admin */}
      <div className="pointer-events-auto order-2 sm:order-3 flex items-center gap-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-amber-500/20 px-2 py-1.5 shadow-2xl">
        {onToggleProjection && projection && (
          <button
            type="button"
            onClick={onToggleProjection}
            className="flex items-center gap-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
            title={
              projection === "globe" ? t.topBar.flatView : t.topBar.globeView
            }
          >
            <span aria-hidden="true">
              {projection === "globe" ? "🌐" : "🗺️"}
            </span>
            <span className="hidden md:inline">
              {projection === "globe" ? t.topBar.globeView : t.topBar.flatView}
            </span>
          </button>
        )}

        {onToggleCompare && (
          <button
            type="button"
            onClick={onToggleCompare}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
              compareMode
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                : "bg-slate-900/80 text-slate-200 hover:bg-slate-800 border-slate-700/70"
            }`}
            title={t.topBar.compare}
          >
            <span aria-hidden="true">⚖️</span>
            <span className="hidden lg:inline">{t.topBar.compare}</span>
          </button>
        )}

        {onToggleClassroomMode && (
          <button
            type="button"
            onClick={onToggleClassroomMode}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
              classroomMode
                ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                : "bg-slate-900/80 text-slate-200 hover:bg-slate-800 border-slate-700/70"
            }`}
            title={t.topBar.classroomMode}
          >
            <span aria-hidden="true">🎓</span>
            <span className="hidden lg:inline">{t.topBar.classroomMode}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLocale}
          className="rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 px-2.5 py-1.5 text-xs font-mono font-semibold text-amber-300 transition cursor-pointer"
          aria-label={`Locale: ${locale}`}
          title={`Language: ${locale} (click to switch)`}
        >
          🌐 {locale === "pt-BR" ? "PT" : locale.toUpperCase()}
        </button>

        <Link
          href="/admin"
          className="flex items-center gap-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-amber-200 transition"
        >
          <span aria-hidden="true">⚙️</span>
          <span className="hidden sm:inline">{t.topBar.admin}</span>
        </Link>
      </div>
    </header>
  );
}

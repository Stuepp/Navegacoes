"use client";

import { useCallback, useEffect, useState } from "react";
import type { Expedition } from "@/types/api";

const STORAGE_KEY = "navegacoes_notes";

interface StudyNotesStore {
  favorites: number[];
  notes: Record<string, string>;
}

const DEFAULT_STORE: StudyNotesStore = {
  favorites: [],
  notes: {},
};

function loadStore(): StudyNotesStore {
  if (typeof window === "undefined") return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<StudyNotesStore>;
    return {
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((n): n is number => typeof n === "number")
        : [],
      notes:
        parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
    };
  } catch {
    return DEFAULT_STORE;
  }
}

function saveStore(store: StudyNotesStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildExpeditionNoteMarkdown(
  expedition: Expedition,
  noteText: string
): string {
  const lines: string[] = [
    `# ${expedition.name}`,
    "",
    `- **Departure:** ${expedition.start?.location ?? "—"} (${expedition.start?.data ?? "—"})`,
    `- **Destination:** ${expedition.end?.location ?? "—"} (${expedition.end?.data ?? "—"})`,
  ];

  if (expedition.crew_size) {
    lines.push(`- **Crew Size:** ${expedition.crew_size}`);
  }

  if (expedition.description) {
    lines.push("", "## Overview", "", expedition.description);
  }

  if (expedition.primary_source_quote) {
    lines.push(
      "",
      "## Primary Source",
      "",
      `> "${expedition.primary_source_quote}"`,
      expedition.primary_source_ref ? `— ${expedition.primary_source_ref}` : ""
    );
  }

  lines.push("", "## Personal Study Notes", "", noteText.trim() || "_No notes recorded._", "");
  return lines.join("\n");
}

export function useStudyNotes() {
  const [store, setStore] = useState<StudyNotesStore>(DEFAULT_STORE);

  useEffect(() => {
    setStore(loadStore());
  }, []);

  const isFavorite = useCallback(
    (expeditionId: number) => store.favorites.includes(expeditionId),
    [store.favorites]
  );

  const toggleFavorite = useCallback((expeditionId: number) => {
    setStore((prev) => {
      const exists = prev.favorites.includes(expeditionId);
      const next: StudyNotesStore = {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== expeditionId)
          : [...prev.favorites, expeditionId],
      };
      saveStore(next);
      return next;
    });
  }, []);

  const getNote = useCallback(
    (expeditionId: number) => store.notes[String(expeditionId)] ?? "",
    [store.notes]
  );

  const setNote = useCallback((expeditionId: number, text: string) => {
    setStore((prev) => {
      const next: StudyNotesStore = {
        ...prev,
        notes: {
          ...prev.notes,
          [String(expeditionId)]: text,
        },
      };
      saveStore(next);
      return next;
    });
  }, []);

  const exportNoteMarkdown = useCallback(
    (expedition: Expedition) => {
      const content = buildExpeditionNoteMarkdown(
        expedition,
        store.notes[String(expedition.id)] ?? ""
      );
      const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const slug = expedition.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      link.href = url;
      link.download = `${slug || `expedition-${expedition.id}`}-notes.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    [store.notes]
  );

  return {
    favorites: store.favorites,
    isFavorite,
    toggleFavorite,
    getNote,
    setNote,
    exportNoteMarkdown,
  };
}

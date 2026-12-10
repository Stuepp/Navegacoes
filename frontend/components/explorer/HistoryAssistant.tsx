"use client";

import { useEffect, useState } from "react";
import * as api from "@/services/api";
import { useLocale } from "@/hooks/useLocale";

interface HistoryAssistantProps {
  expeditionId: number;
  expeditionName: string;
}

export default function HistoryAssistant({
  expeditionId,
  expeditionName,
}: HistoryAssistantProps) {
  const { locale } = useLocale();
  const [available, setAvailable] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .fetchAiStatus()
      .then((res) => {
        if (active) setAvailable(Boolean(res.available));
      })
      .catch(() => {
        if (active) setAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setAnswer(null);
    setError(null);
    setQuestion("");
  }, [expeditionId]);

  if (!available) return null;

  const isPt = locale === "pt-BR";

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await api.askHistoryAssistant(expeditionId, trimmed, locale);
      setAnswer(res.answer);
    } catch {
      setError(
        isPt
          ? "Não foi possível consultar o assistente agora."
          : "Unable to reach the assistant right now."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-slate-900/75 border border-amber-500/25 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
          {isPt ? "✨ Assistente Histórico Contextual" : "✨ Contextual History Assistant"}
        </h4>
        <span className="text-[10px] text-slate-400 truncate max-w-[170px]">
          {expeditionName}
        </span>
      </div>

      <form onSubmit={handleAsk} className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              isPt
                ? "Pergunte sobre esta expedição ou fontes..."
                : "Ask about this expedition or primary sources..."
            }
            className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition disabled:opacity-50"
          >
            {loading ? "..." : isPt ? "Perguntar" : "Ask"}
          </button>
        </div>
      </form>

      {error && (
        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {answer && (
        <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
          {answer}
        </div>
      )}
    </div>
  );
}

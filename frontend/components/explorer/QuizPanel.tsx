"use client";

import { useEffect, useState } from "react";
import type { QuizQuestion } from "@/types/api";
import { useLocale } from "@/hooks/useLocale";

const QUIZ_STORAGE_KEY = "navegacoes_quiz_scores";

interface StoredQuizScore {
  bestScore: number;
  total: number;
}

interface QuizPanelProps {
  expeditionId: number;
  questions: QuizQuestion[];
}

function readStoredScores(): Record<string, StoredQuizScore> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoredQuizScore>) : {};
  } catch {
    return {};
  }
}

export default function QuizPanel({ expeditionId, questions }: QuizPanelProps) {
  const { locale } = useLocale();
  const isPt = locale === "pt-BR";

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [bestRecord, setBestRecord] = useState<StoredQuizScore | null>(null);

  useEffect(() => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
    const scores = readStoredScores();
    setBestRecord(scores[String(expeditionId)] ?? null);
  }, [expeditionId]);

  if (!questions || questions.length === 0) {
    return (
      <div className="rounded-xl bg-slate-900/60 border border-slate-700/60 p-4 text-xs text-slate-400 leading-relaxed">
        {isPt
          ? "Nenhum quiz cadastrado para esta expedição ainda."
          : "No quiz questions are available for this expedition yet."}
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const hasAnswered = selectedOption !== null;
  const isCorrect = hasAnswered && selectedOption === currentQuestion.correctIndex;

  const persistBestScore = (finalScore: number) => {
    const scores = readStoredScores();
    const key = String(expeditionId);
    const existing = scores[key];
    const nextBest: StoredQuizScore = {
      bestScore: existing ? Math.max(existing.bestScore, finalScore) : finalScore,
      total: questions.length,
    };
    scores[key] = nextBest;
    setBestRecord(nextBest);
    try {
      window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(scores));
    } catch {
      // Ignore storage quota / privacy restrictions
    }
  };

  const handleSelectOption = (optionIdx: number) => {
    if (hasAnswered) return;
    setSelectedOption(optionIdx);
    if (optionIdx === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      persistBestScore(score);
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="rounded-xl bg-slate-900/70 border border-amber-500/25 p-5 space-y-4 text-center">
        <div className="text-2xl">{pct >= 70 ? "🧭" : "📜"}</div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-amber-200">
            {isPt ? "Quiz Concluído!" : "Quiz Complete!"}
          </h4>
          <p className="text-xs text-slate-300">
            {isPt ? "Sua pontuação:" : "Your score:"}{" "}
            <span className="font-bold text-amber-300">
              {score} / {questions.length} ({pct}%)
            </span>
          </p>
          {bestRecord && (
            <p className="text-[11px] text-emerald-300/90">
              {isPt ? "Melhor resultado salvo:" : "Saved best score:"}{" "}
              {bestRecord.bestScore} / {bestRecord.total}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="px-4 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-200 transition cursor-pointer"
        >
          {isPt ? "Refazer Quiz" : "Retry Quiz"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>
          {isPt ? "Pergunta" : "Question"} {currentIndex + 1} / {questions.length}
        </span>
        {bestRecord && (
          <span className="text-emerald-300/90">
            {isPt ? "Recorde" : "Best"}: {bestRecord.bestScore}/{bestRecord.total}
          </span>
        )}
      </div>

      <div className="rounded-xl bg-slate-900/70 border border-slate-700/70 p-4 space-y-3">
        <p className="text-xs font-semibold text-slate-100 leading-relaxed">
          {currentQuestion.question}
        </p>

        <div className="space-y-2">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOption === idx;
            const isRightOption = idx === currentQuestion.correctIndex;
            let btnClass =
              "border-slate-700/80 bg-slate-800/60 text-slate-200 hover:border-amber-400/50 hover:bg-slate-800";

            if (hasAnswered) {
              if (isRightOption) {
                btnClass = "border-emerald-500/70 bg-emerald-950/50 text-emerald-200";
              } else if (isSelected) {
                btnClass = "border-red-500/70 bg-red-950/50 text-red-200";
              } else {
                btnClass = "border-slate-800 bg-slate-900/40 text-slate-500";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition flex items-start gap-2 ${
                  hasAnswered ? "cursor-default" : "cursor-pointer"
                } ${btnClass}`}
              >
                <span className="font-bold shrink-0">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span className="leading-snug">{option}</span>
              </button>
            );
          })}
        </div>
      </div>

      {hasAnswered && (
        <div
          className={`rounded-xl border p-3.5 space-y-2 ${
            isCorrect
              ? "bg-emerald-950/35 border-emerald-500/40"
              : "bg-amber-950/35 border-amber-500/40"
          }`}
        >
          <p
            className={`text-xs font-bold ${
              isCorrect ? "text-emerald-300" : "text-amber-300"
            }`}
          >
            {isCorrect
              ? isPt
                ? "✓ Resposta correta!"
                : "✓ Correct answer!"
              : isPt
              ? "✕ Não exatamente."
              : "✕ Not quite."}
          </p>
          <p className="text-[11px] text-slate-200 leading-relaxed">
            {currentQuestion.explanation}
          </p>
          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
            >
              {currentIndex + 1 < questions.length
                ? isPt
                  ? "Próxima →"
                  : "Next →"
                : isPt
                ? "Ver Resultado"
                : "See Results"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

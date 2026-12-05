"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, GraduationCap } from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";

export default function AcademyPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  async function completeLesson(courseId: string, lessonId: string) {
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "academy_progress", courseId, lessonId }),
    });
    if (res.ok) {
      notify("Lesson completed!", "success");
      await reload();
    }
  }

  async function submitQuiz(courseId: string) {
    const ans = quizAnswers[courseId] ?? 0;
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "academy_progress", courseId, quizAnswers: [ans] }),
    });
    if (res.ok) {
      notify("Quiz graded & progress updated.", "success");
      await reload();
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div>
            <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
              CONTINUOUS LEARNING & CERTIFICATION
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              NETRA Academy
            </h1>
          </div>

          <div className="space-y-5">
            {data.courses.map((c) => {
              const enr = c.enrolments.find((e) => e.employeeId === data.user.id);
              return (
                <SpotlightCard key={c.id} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-[#D7193F]" />
                        <span className="font-mono text-[11px] text-[#BFC2C7]">{c.code}</span>
                        <StatusBadge label={c.difficulty} tone="titanium" />
                        {enr?.certificateCode && <StatusBadge label={`CERTIFIED · ${enr.certificateCode}`} tone="success" />}
                      </div>
                      <h2 className="font-display text-xl font-semibold text-white mt-1">{c.title}</h2>
                      <p className="text-[12.5px] text-[#929292]">{c.description}</p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {c.lessons.map((les) => {
                      const done = enr?.completedLessonIds.includes(les.id);
                      return (
                        <div key={les.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="max-w-2xl">
                            <div className="font-medium text-white text-[13.5px]">{les.title}</div>
                            <p className="text-[12px] text-[#929292] mt-1">{les.content}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => completeLesson(c.id, les.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] border ${
                              done
                                ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
                                : "bg-white text-[#090909] border-white font-semibold"
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> {done ? "Completed" : "Mark Complete"}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {c.quiz.length > 0 && (
                    <div className="rounded-xl bg-[#111114] border border-[#BFC2C7]/15 p-4 space-y-3">
                      <div className="font-display font-semibold text-white text-[14px] flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#D7193F]" /> Certification Assessment
                      </div>
                      <div className="text-[13px] text-[#BFC2C7]">{c.quiz[0].question}</div>
                      <div className="space-y-1.5">
                        {c.quiz[0].options.map((opt, idx) => (
                          <label key={idx} className="flex items-center gap-2 text-[12.5px] text-white cursor-pointer">
                            <input
                              type="radio"
                              name={`quiz-${c.id}`}
                              checked={(quizAnswers[c.id] ?? 0) === idx}
                              onChange={() => setQuizAnswers((p) => ({ ...p, [c.id]: idx }))}
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                      <button type="button" onClick={() => submitQuiz(c.id)} className="px-4 py-1.5 rounded-lg bg-[#D7193F] text-white font-semibold text-[12px]">
                        Submit Assessment
                      </button>
                    </div>
                  )}
                </SpotlightCard>
              );
            })}
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Edit3,
  ExternalLink,
  GraduationCap,
  Link2,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  X,
  Youtube,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { EmptyState, PageTransition, SkeletonBlock, SpotlightCard, StatusBadge } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { Course } from "@/lib/types";

const DEPARTMENT_TRACKS = [
  "All",
  "Backend",
  "Frontend",
  "Full Stack",
  "Cybersecurity",
  "Y Combinator & Startups",
  "AI / ML",
  "General",
];

function getYouTubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.trim());
    const listId = u.searchParams.get("list");
    if (listId) {
      return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}`;
    }
    const videoId =
      u.searchParams.get("v") ||
      (u.hostname.includes("youtu.be") ? u.pathname.replace("/", "") : "");
    if (videoId) {
      return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
    }
  } catch {
    return null;
  }
  return null;
}

export default function AcademyPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [selectedTrack, setSelectedTrack] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [showNew, setShowNew] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [playingCourseId, setPlayingCourseId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [departmentTrack, setDepartmentTrack] = useState("Full Stack");
  const [difficulty, setDifficulty] = useState<"foundational" | "intermediate" | "advanced">("intermediate");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [extraLinksText, setExtraLinksText] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonContent, setLessonContent] = useState("");

  const availableTracks = useMemo(() => {
    const deptNames = (data?.departments || []).map((d) => d.name);
    return Array.from(new Set([...DEPARTMENT_TRACKS, ...deptNames]));
  }, [data?.departments]);

  const filteredCourses = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.courses.filter((c) => {
      if (
        selectedTrack !== "All" &&
        (c.departmentTrack || c.track || "General").toLowerCase() !== selectedTrack.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.departmentTrack || c.track || "").toLowerCase().includes(q) ||
        c.lessons.some(
          (l) => l.title.toLowerCase().includes(q) || l.content.toLowerCase().includes(q)
        )
      );
    });
  }, [data, selectedTrack, searchQuery]);

  function parseResourceLinks(raw: string) {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, url] = line.includes("|") ? line.split("|").map((s) => s.trim()) : [line, line];
        return { label, url };
      });
  }

  function resetForm() {
    setTitle("");
    setDescription("");
    setDepartmentTrack("Full Stack");
    setDifficulty("intermediate");
    setYoutubeUrl("");
    setExtraLinksText("");
    setLessonTitle("");
    setLessonContent("");
    setEditingCourse(null);
  }

  function startEdit(course: Course) {
    setEditingCourse(course);
    setTitle(course.title);
    setDescription(course.description);
    setDepartmentTrack(course.departmentTrack || course.track || "General");
    setDifficulty(course.difficulty);
    setYoutubeUrl(course.youtubeUrl || "");
    setExtraLinksText(
      (course.resourceLinks || []).map((r) => `${r.label} | ${r.url}`).join("\n")
    );
    setShowNew(true);
  }

  async function saveCourse(e: React.FormEvent) {
    e.preventDefault();
    const resourceLinks = parseResourceLinks(extraLinksText);
    const payload = editingCourse
      ? {
          domain: "academy_update",
          courseId: editingCourse.id,
          title,
          description,
          departmentTrack,
          youtubeUrl,
          resourceLinks,
        }
      : {
          domain: "academy_create",
          title,
          description,
          departmentTrack,
          difficulty,
          youtubeUrl,
          resourceLinks,
          lessonTitle,
          lessonContent,
        };

    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      resetForm();
      setShowNew(false);
      notify(editingCourse ? "Course & playlist updated." : "Course published to Academy.", "success");
      await reload();
    } else {
      notify("Unable to save course.", "error");
    }
  }

  async function deleteCourse(courseId: string, courseTitle: string) {
    if (!window.confirm(`Delete course "${courseTitle}"?`)) return;
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "academy_delete", courseId }),
    });
    if (res.ok) {
      notify("Course deleted.", "success");
      await reload();
    }
  }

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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                DEPARTMENT TRACKS · YOUTUBE PLAYLISTS · STARTUP & ENGINEERING ACADEMY
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                NETRA Academy & Department Courses
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                if (showNew) resetForm();
                setShowNew((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-semibold text-[12.5px]"
            >
              <Plus className="w-4 h-4" /> Add Course / YouTube Playlist
            </button>
          </div>

          {/* Search & Department Filter Strip */}
          <div className="space-y-3">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-2.5" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses, YouTube playlists, topics, or tracks..."
                className="w-full bg-[#121216] border border-[#BFC2C7]/20 rounded-xl pl-10 pr-4 py-2 text-[13px] text-white placeholder-[#7A7A86] focus:outline-none focus:border-[#D7193F]/50"
              />
            </div>
            <div className="flex flex-wrap gap-2">
            {availableTracks.map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => setSelectedTrack(track)}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-colors border ${
                  selectedTrack === track
                    ? "bg-[#D7193F] border-[#D7193F] text-white"
                    : "bg-[#141418] border-[#BFC2C7]/15 text-[#BFC2C7] hover:text-white hover:border-[#BFC2C7]/35"
                }`}
              >
                {track}
              </button>
            ))}
            </div>
          </div>

          {showNew && (
            <SpotlightCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-white">
                  {editingCourse ? `Edit Course: ${editingCourse.title}` : "Publish Department Course / YouTube Playlist"}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowNew(false);
                  }}
                  className="text-[#929292] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={saveCourse} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Course Title (e.g. Y Combinator Startup School)"
                  className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <select
                  value={departmentTrack}
                  onChange={(e) => setDepartmentTrack(e.target.value)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  {availableTracks
                    .filter((t) => t !== "All")
                    .map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                </select>
                <input
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="YouTube Playlist or Video URL (https://youtube.com/playlist?list=...)"
                  className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
                />
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  <option value="foundational">Foundational</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description & learning outcome"
                  className="md:col-span-3 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                {!editingCourse && (
                  <>
                    <input
                      value={lessonTitle}
                      onChange={(e) => setLessonTitle(e.target.value)}
                      placeholder="Module 1 Title (optional)"
                      className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                    />
                    <input
                      value={lessonContent}
                      onChange={(e) => setLessonContent(e.target.value)}
                      placeholder="Module 1 notes or instructions"
                      className="md:col-span-2 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                    />
                  </>
                )}
                <textarea
                  rows={2}
                  value={extraLinksText}
                  onChange={(e) => setExtraLinksText(e.target.value)}
                  placeholder={"Extra resource links (one per line: Label | https://...)\ne.g. OWASP Top 10 | https://owasp.org/www-project-top-ten/"}
                  className="md:col-span-3 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[12.5px] font-mono text-white"
                />
                <div className="md:col-span-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setShowNew(false);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#171717] text-[#BFC2C7] text-[12.5px]"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12.5px]">
                    {editingCourse ? "Update Course" : "Publish Course"}
                  </button>
                </div>
              </form>
            </SpotlightCard>
          )}

          {filteredCourses.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title={`No Courses in ${selectedTrack}`}
              description="Click 'Add Course / YouTube Playlist' above to add YouTube playlists and learning links for this department."
            />
          ) : (
            <div className="space-y-5">
              {filteredCourses.map((c) => {
                const enr = c.enrolments.find((e) => e.employeeId === data.user.id);
                const embedUrl = getYouTubeEmbedUrl(c.youtubeUrl);
                const isPlaying = playingCourseId === c.id;
                return (
                  <SpotlightCard key={c.id} className="p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-[#D7193F]" />
                          <span className="font-mono text-[11px] text-[#BFC2C7]">{c.code}</span>
                          <StatusBadge label={c.departmentTrack || c.track || "General"} tone="crimson" />
                          <StatusBadge label={c.difficulty} tone="titanium" />
                          {enr?.certificateCode && <StatusBadge label={`CERTIFIED · ${enr.certificateCode}`} tone="success" />}
                        </div>
                        <h2 className="font-display text-xl font-semibold text-white mt-1.5">{c.title}</h2>
                        <p className="text-[12.5px] text-[#929292]">{c.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#171717] hover:bg-[#222228] border border-[#BFC2C7]/20 text-[11.5px] text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCourse(c.id, c.title)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#260D14] border border-[#D7193F]/40 text-[11.5px] text-[#FF8A9E]"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>

                    {/* YouTube Playlist / Video Bar & Inline Player */}
                    {c.youtubeUrl && (
                      <div className="rounded-xl bg-[#121215] border border-[#D7193F]/25 p-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[13px] font-medium text-white">
                            <Youtube className="w-4 h-4 text-[#FF3B5C]" />
                            <span>YouTube Course Playlist / Video</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {embedUrl && (
                              <button
                                type="button"
                                onClick={() => setPlayingCourseId(isPlaying ? null : c.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D7193F] text-white text-[12px] font-semibold"
                              >
                                <PlayCircle className="w-3.5 h-3.5" /> {isPlaying ? "Hide Player" : "Watch Here"}
                              </button>
                            )}
                            <a
                              href={c.youtubeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1C22] border border-[#BFC2C7]/20 text-[12px] text-white hover:bg-[#25252D]"
                            >
                              Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                        {isPlaying && embedUrl && (
                          <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-black">
                            <iframe
                              src={embedUrl}
                              title={c.title}
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Extra Resource Links */}
                    {c.resourceLinks && c.resourceLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {c.resourceLinks.map((rl, idx) => (
                          <a
                            key={idx}
                            href={rl.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14141A] border border-[#BFC2C7]/15 text-[12px] text-[#BFC2C7] hover:text-white hover:border-white/35"
                          >
                            <Link2 className="w-3.5 h-3.5 text-[#D7193F]" />
                            <span>{rl.label}</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </a>
                        ))}
                      </div>
                    )}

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
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}

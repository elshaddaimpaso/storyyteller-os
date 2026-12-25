"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { deleteCourse as deleteLocalCourse } from "@/lib/local-db/academic-repository";
import { syncNow } from "@/lib/local-db/sync";
import { Button } from "@/components/ui/button";
import type { Assessment } from "@/lib/schemas/academic";
import { CourseFormDialog } from "./course-form-dialog";
import { AssessmentFormDialog } from "./view/assessment-form-dialog";
import { Clock3, GraduationCap } from "lucide-react";

export function AcademicClient({
  userId,
  initialTab = "courses",
  selectedAssessmentId,
}: {
  userId: string;
  initialTab?: "courses" | "assessments";
  selectedAssessmentId?: string;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [activeTab, setActiveTab] = useState<"courses" | "assessments">(initialTab);
  const [now] = useState(() => Date.now());
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [assessmentCourseId, setAssessmentCourseId] = useState("");
  const [assessmentFilter, setAssessmentFilter] = useState("all");
  const [assessmentForm, setAssessmentForm] = useState<{
    courseId: string;
    initial: Assessment | null;
  } | null>(null);

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  async function handleDeleteCourse(courseId: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This action cannot be undone.`)) return;

    setDeleteError(null);
    setDeletingCourseId(courseId);
    try {
      await deleteLocalCourse(userId, courseId);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Failed to delete course.");
    } finally {
      setDeletingCourseId(null);
    }
  }

  const courses = useLiveQuery(
    () => db.courses.where("user_id").equals(userId).filter(c => c._sync_status !== "deleted").toArray(),
    [userId],
    []
  );
  const assessments = useLiveQuery(
    () =>
      db.assessments
        .where("user_id")
        .equals(userId)
        .filter((assessment) => assessment._sync_status !== "deleted" && !assessment.deleted_at)
        .toArray(),
    [userId],
    []
  );
  const modules = useLiveQuery(
    () => db.modules.where("user_id").equals(userId).filter((module) => module._sync_status !== "deleted").toArray(),
    [userId],
    []
  );
  const topics = useLiveQuery(
    () => db.topics.where("user_id").equals(userId).filter((topic) => topic._sync_status !== "deleted").toArray(),
    [userId],
    []
  );
  const sessions = useLiveQuery(
    () => db.study_sessions.where("user_id").equals(userId).filter((session) => session._sync_status !== "deleted" && session.session_type === "focus").toArray(),
    [userId],
    []
  );
  const selectedCourseId = assessmentCourseId || courses[0]?.id || "";
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const sortedAssessments = [...assessments].sort((a, b) => {
    if (!a.scheduled_at) return b.scheduled_at ? 1 : 0;
    if (!b.scheduled_at) return -1;
    return a.scheduled_at.localeCompare(b.scheduled_at);
  });
  const visibleAssessments = sortedAssessments.filter((assessment) => {
    if (assessmentFilter === "all") return true;
    if (assessmentFilter === "upcoming") return !!assessment.scheduled_at && new Date(assessment.scheduled_at).getTime() >= now;
    if (assessmentFilter === "past") return !!assessment.scheduled_at && new Date(assessment.scheduled_at).getTime() < now;
    return assessment.score === null;
  });
  const scoredAssessments = sortedAssessments
    .filter((assessment) => assessment.score !== null && assessment.max_score !== null && assessment.max_score > 0)
    .sort((a, b) => (a.scheduled_at ?? a.created_at).localeCompare(b.scheduled_at ?? b.created_at))
    .slice(-8);
  const courseStats = new Map(courses.map((course) => {
    const courseModuleIds = new Set(modules.filter((module) => module.course_id === course.id).map((module) => module.id));
    const courseTopics = topics.filter((topic) => courseModuleIds.has(topic.module_id));
    const courseSessions = sessions.filter((session) => session.course_id === course.id);
    const nextAssessment = assessments
      .filter((assessment) => assessment.course_id === course.id && assessment.scheduled_at && new Date(assessment.scheduled_at).getTime() >= now)
      .sort((a, b) => (a.scheduled_at ?? "").localeCompare(b.scheduled_at ?? ""))[0];
    return [course.id, {
      topics: courseTopics.length,
      completed: courseTopics.filter((topic) => topic.status === "completed").length,
      needsReview: courseTopics.filter((topic) => topic.status === "needs_review").length,
      studyMinutes: courseSessions.reduce((total, session) => total + session.duration_minutes, 0),
      nextAssessment,
    }];
  }));

  useEffect(() => {
    if (!selectedAssessmentId) return;
    const frame = window.requestAnimationFrame(() => {
      const assessmentElement = document.getElementById(
        `assessment-${selectedAssessmentId}`
      );
      assessmentElement?.scrollIntoView({ behavior: "smooth", block: "center" });
      assessmentElement?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedAssessmentId, assessments.length]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Academic</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {courses.length} course{courses.length === 1 ? "" : "s"} ·{" "}
            {assessments.length} assessment{assessments.length === 1 ? "" : "s"}
          </p>
        </div>
        {activeTab === "courses" && (
          <Button onClick={() => setShowCreate(true)}>New course</Button>
        )}
      </div>

      <div role="tablist" aria-label="Academic sections" className="flex gap-1 border-b">
        {(["courses", "assessments"] as const).map((tab) => (
          <button
            key={tab}
            id={`academic-${tab}-tab`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls={`academic-${tab}-panel`}
            onClick={() => setActiveTab(tab)}
            className={`border-b-2 px-3 py-2 text-sm capitalize ${
              activeTab === tab
                ? "border-foreground font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}

      {activeTab === "courses" ? (
        <section
          id="academic-courses-panel"
          role="tabpanel"
          aria-labelledby="academic-courses-tab"
        >
          {courses.length === 0 ? (
            <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              No courses yet. Create one to start organising your study.
            </p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {courses.map((c) => {
                const stats = courseStats.get(c.id);
                const progress = stats?.topics ? Math.round((stats.completed / stats.topics) * 100) : 0;
                return (
                <li key={c.id} className="space-y-3 rounded-xl border bg-card p-4">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                    <Link
                      href={`/academic/view?id=${c.id}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {c.title}
                    </Link>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {c.code && <span>{c.code}</span>}
                      {c._sync_status === "pending" && (
                        <span className="text-[10px] text-accent-amber">Syncing...</span>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${c.title}`} title="Delete course" disabled={deletingCourseId === c.id} onClick={() => void handleDeleteCourse(c.id, c.title)}>
                    <Trash2 className="text-destructive" />
                  </Button>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>Topic progress</span><span>{stats?.completed ?? 0}/{stats?.topics ?? 0} · {progress}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-[var(--accent-primary)]" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock3 className="size-3" />{Math.floor((stats?.studyMinutes ?? 0) / 60)}h {(stats?.studyMinutes ?? 0) % 60}m studied</span>
                      {(stats?.needsReview ?? 0) > 0 && <span className="text-amber-600">{stats?.needsReview} need review</span>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                    {stats?.nextAssessment ? (
                      <span className="min-w-0 text-[10px] text-muted-foreground">
                        Next: {stats.nextAssessment.title} · {new Date(stats.nextAssessment.scheduled_at!).toLocaleDateString()}
                      </span>
                    ) : <span className="text-[10px] text-muted-foreground">No upcoming assessment</span>}
                    <Link href={`/study?course=${encodeURIComponent(c.id)}`} className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline">
                      <GraduationCap className="size-3.5" /> Study
                    </Link>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section
          id="academic-assessments-panel"
          role="tabpanel"
          aria-labelledby="academic-assessments-tab"
          className="space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Assessments across your courses.
            </p>
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter assessments"
                value={assessmentFilter}
                onChange={(event) => setAssessmentFilter(event.target.value)}
                className="h-9 rounded-md border bg-background px-2 text-sm"
              >
                <option value="all">All assessments</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
                <option value="unscored">Unscored</option>
              </select>
              <select
                aria-label="Course for new assessment"
                value={selectedCourseId}
                onChange={(event) => setAssessmentCourseId(event.target.value)}
                disabled={courses.length === 0}
                className="h-9 max-w-48 rounded-md border bg-background px-2 text-sm"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
              <Button
                onClick={() =>
                  setAssessmentForm({ courseId: selectedCourseId, initial: null })
                }
                disabled={!selectedCourseId}
              >
                New assessment
              </Button>
            </div>
          </div>

          {scoredAssessments.length > 0 && (
            <section className="rounded-xl border bg-card p-4">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Score trend</h2>
                  <p className="text-[10px] text-muted-foreground">Recent assessments · percent of maximum</p>
                </div>
                <span className="text-xs text-muted-foreground">{scoredAssessments.length} scores</span>
              </div>
              <div className="flex h-24 items-end gap-2">
                {scoredAssessments.map((assessment) => {
                  const percentage = Math.max(0, Math.min(100, (Number(assessment.score) / Number(assessment.max_score)) * 100));
                  return (
                    <div key={assessment.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[9px] text-muted-foreground">{Math.round(percentage)}%</span>
                      <div className="w-full max-w-10 rounded-t bg-[var(--accent-primary)]/75" style={{ height: `${Math.max(5, percentage * 0.6)}px` }} title={`${assessment.title}: ${percentage.toFixed(1)}%`} />
                      <span className="max-w-full truncate text-[9px] text-muted-foreground">{assessment.title}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {visibleAssessments.length === 0 ? (
            <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              No assessments yet. Add one to track upcoming work and scores.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border bg-card">
              {visibleAssessments.map((assessment) => (
                <li
                  key={assessment.id}
                  id={`assessment-${assessment.id}`}
                  tabIndex={-1}
                  className="flex flex-wrap items-start justify-between gap-3 p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{assessment.title}</p>
                    <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                      {assessment.kind} · {courseById.get(assessment.course_id)?.title ?? "Unknown course"}
                    </p>
                    {assessment.scheduled_at && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(assessment.scheduled_at).toLocaleString()}
                      </p>
                    )}
                    {(assessment.score != null || assessment.max_score != null) && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Score: {assessment.score ?? "—"} / {assessment.max_score ?? "—"}
                      </p>
                    )}
                    {assessment.notes && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {assessment.notes}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAssessmentForm({
                        courseId: assessment.course_id,
                        initial: assessment,
                      })
                    }
                  >
                    Edit
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {showCreate && (
        <CourseFormDialog
          key="new-course"
          userId={userId}
          initial={null}
          onClose={() => setShowCreate(false)}
        />
      )}
      {assessmentForm && (
        <AssessmentFormDialog
          courseId={assessmentForm.courseId}
          initial={assessmentForm.initial}
          onClose={() => setAssessmentForm(null)}
          onSaved={() => {
            syncNow(userId).catch(console.error);
          }}
        />
      )}
    </div>
  );
}
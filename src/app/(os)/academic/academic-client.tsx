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
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [assessmentCourseId, setAssessmentCourseId] = useState("");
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
  const selectedCourseId = assessmentCourseId || courses[0]?.id || "";
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const sortedAssessments = [...assessments].sort((a, b) => {
    if (!a.scheduled_at) return b.scheduled_at ? 1 : 0;
    if (!b.scheduled_at) return -1;
    return a.scheduled_at.localeCompare(b.scheduled_at);
  });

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
            <ul className="divide-y rounded-lg border bg-card">
              {courses.map((c) => (
                <li key={c.id} className="flex items-center gap-3 p-3">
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
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${c.title}`}
                    title="Delete course"
                    disabled={deletingCourseId === c.id}
                    onClick={() => void handleDeleteCourse(c.id, c.title)}
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                </li>
              ))}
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

          {sortedAssessments.length === 0 ? (
            <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              No assessments yet. Add one to track upcoming work and scores.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border bg-card">
              {sortedAssessments.map((assessment) => (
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
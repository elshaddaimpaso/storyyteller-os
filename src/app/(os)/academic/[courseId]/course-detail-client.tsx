"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchCourseTree,
  deleteModule,
  deleteTopic,
  setTopicStatus,
  deleteLecture,
  deleteAssessment,
} from "@/lib/queries/academic";
import type {
  Course,
  Module,
  Topic,
  Lecture,
  Assessment,
  TopicStatus,
} from "@/lib/schemas/academic";
import { Button } from "@/components/ui/button";
import { CourseFormDialog } from "../course-form-dialog";
import { ModuleFormDialog } from "./module-form-dialog";
import { TopicFormDialog } from "./topic-form-dialog";
import { LectureFormDialog } from "./lecture-form-dialog";
import { AssessmentFormDialog } from "./assessment-form-dialog";

const topicStatusLabel: Record<TopicStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  needs_review: "Needs review",
  completed: "Completed",
};

const topicStatusClass: Record<TopicStatus, string> = {
  not_started: "text-muted-foreground",
  in_progress: "text-blue-600",
  needs_review: "text-orange-600",
  completed: "text-green-600",
};

export function CourseDetailClient({
  course: initialCourse,
  modules: initialModules,
  topics: initialTopics,
  lectures: initialLectures,
  assessments: initialAssessments,
}: {
  course: Course;
  modules: Module[];
  topics: Topic[];
  lectures: Lecture[];
  assessments: Assessment[];
}) {
  const qc = useQueryClient();
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [moduleForm, setModuleForm] = useState<{
    open: boolean;
    editing: Module | null;
  }>({ open: false, editing: null });
  const [topicForm, setTopicForm] = useState<{
    open: boolean;
    moduleId: string;
    editing: Topic | null;
  }>({ open: false, moduleId: "", editing: null });
  const [lectureForm, setLectureForm] = useState<{
    open: boolean;
    editing: Lecture | null;
  }>({ open: false, editing: null });
  const [assessmentForm, setAssessmentForm] = useState<{
    open: boolean;
    editing: Assessment | null;
  }>({ open: false, editing: null });

  const { data } = useQuery({
    queryKey: ["course-tree", initialCourse.id],
    queryFn: () => fetchCourseTree(initialCourse.id),
    initialData: {
      course: initialCourse,
      modules: initialModules,
      topics: initialTopics,
      lectures: initialLectures,
      assessments: initialAssessments,
    },
  });

  const course = data.course ?? initialCourse;
  const modules = data.modules;
  const topics = data.topics;
  const lectures = data.lectures;
  const assessments = data.assessments;

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["course-tree", course.id] });

  const delModule = useMutation({ mutationFn: deleteModule, onSuccess: invalidate });
  const delTopic = useMutation({ mutationFn: deleteTopic, onSuccess: invalidate });
  const delLecture = useMutation({ mutationFn: deleteLecture, onSuccess: invalidate });
  const delAssessment = useMutation({
    mutationFn: deleteAssessment,
    onSuccess: invalidate,
  });
  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TopicStatus }) =>
      setTopicStatus(id, status),
    onSuccess: invalidate,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-6 py-10">
      <div>
        <Link
          href="/academic"
          className="text-xs text-muted-foreground underline-offset-2 hover:underline"
        >
          ← All courses
        </Link>
        <div className="mt-2 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{course.title}</h1>
            {course.code && (
              <p className="mt-0.5 text-xs text-muted-foreground">{course.code}</p>
            )}
            {course.description && (
              <p className="mt-2 text-sm text-muted-foreground">{course.description}</p>
            )}
          </div>
          <Button variant="outline" onClick={() => setShowCourseForm(true)}>
            Edit
          </Button>
        </div>
      </div>

      {/* Modules */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Modules</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setModuleForm({ open: true, editing: null })}
          >
            New module
          </Button>
        </div>
        {modules.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No modules yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {modules.map((m) => {
              const mTopics = topics
                .filter((t) => t.module_id === m.id)
                .sort((a, b) => a.order_index - b.order_index);
              return (
                <li key={m.id} className="rounded-lg border bg-card">
                  <div className="flex items-start justify-between gap-3 border-b p-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{m.title}</div>
                      {m.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {m.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs">
                      <button
                        onClick={() =>
                          setTopicForm({ open: true, moduleId: m.id, editing: null })
                        }
                        className="text-muted-foreground hover:text-foreground"
                      >
                        + Topic
                      </button>
                      <button
                        onClick={() => setModuleForm({ open: true, editing: m })}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete "${m.title}" and its topics?`))
                            delModule.mutate(m.id);
                        }}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  {mTopics.length === 0 ? (
                    <p className="p-3 text-xs text-muted-foreground">No topics yet.</p>
                  ) : (
                    <ul className="divide-y">
                      {mTopics.map((t) => (
                        <li
                          key={t.id}
                          className="flex items-center gap-3 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-sm">{t.title}</div>
                            <div className="mt-0.5 flex items-center gap-2 text-muted-foreground">
                              <select
                                value={t.status}
                                onChange={(e) =>
                                  statusMut.mutate({
                                    id: t.id,
                                    status: e.target.value as TopicStatus,
                                  })
                                }
                                className={`bg-transparent text-xs ${topicStatusClass[t.status]}`}
                              >
                                {(
                                  Object.keys(topicStatusLabel) as TopicStatus[]
                                ).map((s) => (
                                  <option key={s} value={s}>
                                    {topicStatusLabel[s]}
                                  </option>
                                ))}
                              </select>
                              <span>·</span>
                              <span>{t.difficulty}</span>
                            </div>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <button
                              onClick={() =>
                                setTopicForm({
                                  open: true,
                                  moduleId: m.id,
                                  editing: t,
                                })
                              }
                              className="text-muted-foreground hover:text-foreground"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Delete topic "${t.title}"?`))
                                  delTopic.mutate(t.id);
                              }}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              Delete
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Lectures */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Lectures</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLectureForm({ open: true, editing: null })}
          >
            New lecture
          </Button>
        </div>
        {lectures.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No lectures yet.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {lectures.map((lec) => (
              <li key={lec.id} className="flex items-start gap-3 p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{lec.title}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {lec.delivered_at
                      ? new Date(lec.delivered_at).toLocaleDateString()
                      : "No date"}
                    {lec.notes && <> · {lec.notes.slice(0, 80)}{lec.notes.length > 80 ? "…" : ""}</>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <button
                    onClick={() => setLectureForm({ open: true, editing: lec })}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete lecture "${lec.title}"?`))
                        delLecture.mutate(lec.id);
                    }}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Assessments */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Assessments</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAssessmentForm({ open: true, editing: null })}
          >
            New assessment
          </Button>
        </div>
        {assessments.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No assessments yet.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {assessments.map((a) => (
              <li key={a.id} className="flex items-start gap-3 p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{a.title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="uppercase tracking-wide">{a.kind}</span>
                    {a.scheduled_at && (
                      <>
                        <span>·</span>
                        <span>{new Date(a.scheduled_at).toLocaleDateString()}</span>
                      </>
                    )}
                    {a.score != null && a.max_score != null && (
                      <>
                        <span>·</span>
                        <span>
                          {a.score}/{a.max_score}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <button
                    onClick={() => setAssessmentForm({ open: true, editing: a })}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete assessment "${a.title}"?`))
                        delAssessment.mutate(a.id);
                    }}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showCourseForm && (
        <CourseFormDialog
          key={`course-${course.id}`}
          initial={course}
          onClose={() => setShowCourseForm(false)}
        />
      )}
      {moduleForm.open && (
        <ModuleFormDialog
          key={moduleForm.editing?.id ?? "new-module"}
          courseId={course.id}
          initial={moduleForm.editing}
          onClose={() => setModuleForm({ open: false, editing: null })}
        />
      )}
      {topicForm.open && (
        <TopicFormDialog
          key={topicForm.editing?.id ?? "new-topic"}
          moduleId={topicForm.moduleId}
          initial={topicForm.editing}
          onClose={() => setTopicForm({ open: false, moduleId: "", editing: null })}
        />
      )}
      {lectureForm.open && (
        <LectureFormDialog
          key={lectureForm.editing?.id ?? "new-lecture"}
          courseId={course.id}
          modules={modules}
          initial={lectureForm.editing}
          onClose={() => setLectureForm({ open: false, editing: null })}
        />
      )}
      {assessmentForm.open && (
        <AssessmentFormDialog
          key={assessmentForm.editing?.id ?? "new-assessment"}
          courseId={course.id}
          initial={assessmentForm.editing}
          onClose={() => setAssessmentForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}
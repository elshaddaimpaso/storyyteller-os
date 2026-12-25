"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import type { Module, Topic } from "@/lib/schemas/academic";
import { Button } from "@/components/ui/button";
import { CalendarClock, Clock3, GraduationCap } from "lucide-react";
import { CourseFormDialog } from "../course-form-dialog";
import { ModuleFormDialog } from "./module-form-dialog";
import { TopicFormDialog } from "./topic-form-dialog";

export function CourseDetailClient() {
  const searchParams = useSearchParams();
  const courseId = searchParams.get("id");
  const [now] = useState(() => Date.now());
  const [showEdit, setShowEdit] = useState(false);
  const [moduleForm, setModuleForm] = useState<{ open: boolean; editing: Module | null }>({ open: false, editing: null });
  const [topicForm, setTopicForm] = useState<{ open: boolean; moduleId: string; editing: Topic | null }>({ open: false, moduleId: "", editing: null });

  const course = useLiveQuery(() => courseId ? db.courses.get(courseId) : undefined, [courseId]);
  const modules = useLiveQuery(() => courseId ? db.modules.where("course_id").equals(courseId).filter(m => m._sync_status !== "deleted").toArray() : [], [courseId]);
  const topics = useLiveQuery(() => db.topics.where("user_id").equals(course?.user_id || "").filter(t => t._sync_status !== "deleted").toArray(), [course?.user_id]);
  const lectures = useLiveQuery(() =>
    courseId
      ? db.lectures.where("course_id").equals(courseId).filter((lecture) => lecture._sync_status !== "deleted").toArray()
      : [],
  [courseId], []);
  const linkedNotes = useLiveQuery(() =>
    course?.user_id
      ? db.notes.where("user_id").equals(course.user_id).filter((note) => note._sync_status !== "deleted" && !note.deleted_at).toArray()
      : [],
  [course?.user_id], []);
  const sessions = useLiveQuery(() =>
    course?.user_id
      ? db.study_sessions.where("user_id").equals(course.user_id).filter((session) => session._sync_status !== "deleted" && session.course_id === courseId && session.session_type === "focus").toArray()
      : [],
  [course?.user_id, courseId], []);
  const assessments = useLiveQuery(() =>
    course?.user_id
      ? db.assessments.where("user_id").equals(course.user_id).filter((assessment) => assessment._sync_status !== "deleted" && assessment.course_id === courseId).toArray()
      : [],
  [course?.user_id, courseId], []);

  if (!courseId) return <div className="p-10 text-center">No course ID provided.</div>;
  if (!course) return <div className="p-10 text-center">Loading course...</div>;

  const courseTopics = topics?.filter((topic) => modules?.some((module) => module.id === topic.module_id)) ?? [];
  const completedTopics = courseTopics.filter((topic) => topic.status === "completed").length;
  const reviewedTopics = courseTopics.filter((topic) => topic.status === "needs_review").length;
  const progress = courseTopics.length ? Math.round((completedTopics / courseTopics.length) * 100) : 0;
  const studyMinutes = sessions?.reduce((total, session) => total + session.duration_minutes, 0) ?? 0;
  const nextAssessment = assessments
    ?.filter((assessment) => assessment.scheduled_at && new Date(assessment.scheduled_at).getTime() >= now)
    .sort((a, b) => (a.scheduled_at ?? "").localeCompare(b.scheduled_at ?? ""))[0];

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-6 py-10">
      <Link href="/academic" className="text-xs text-muted-foreground hover:underline">← All courses</Link>
      
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{course.title}</h1>
          {course.code && <p className="mt-0.5 text-xs text-muted-foreground">{course.code}</p>}
        </div>
        <div className="flex gap-2">
          <Link href={`/study?course=${encodeURIComponent(course.id)}`} className="inline-flex h-9 items-center gap-2 rounded-md bg-[var(--accent-primary)] px-3 text-sm font-medium text-black hover:opacity-90">
            <GraduationCap className="size-4" /> Study course
          </Link>
          <Button variant="outline" onClick={() => setShowEdit(true)}>Edit</Button>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Course coverage</span><span>{progress}%</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-[var(--accent-primary)]" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs">{completedTopics} of {courseTopics.length} topics completed</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3.5" />Study time</div>
          <p className="mt-2 text-lg font-semibold">{Math.floor(studyMinutes / 60)}h {studyMinutes % 60}m</p>
          <p className="text-xs text-muted-foreground">{sessions?.length ?? 0} linked sessions</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarClock className="size-3.5" />Next assessment</div>
          {nextAssessment ? (
            <>
              <p className="mt-2 truncate text-sm font-semibold">{nextAssessment.title}</p>
              <p className="text-xs text-muted-foreground">{new Date(nextAssessment.scheduled_at!).toLocaleDateString()}</p>
            </>
          ) : <p className="mt-2 text-sm text-muted-foreground">None scheduled</p>}
        </div>
      </section>
      {reviewedTopics > 0 && (
        <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          {reviewedTopics} {reviewedTopics === 1 ? "topic needs" : "topics need"} review.
        </p>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Modules</h2>
          <Button size="sm" variant="outline" onClick={() => setModuleForm({ open: true, editing: null })}>New module</Button>
        </div>
        {modules?.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">No modules yet.</p>
        ) : (
          <ul className="space-y-3">
            {modules?.map((m) => {
              const mTopics = topics?.filter(t => t.module_id === m.id) || [];
              return (
                <li key={m.id} className="rounded-lg border bg-card">
                  <div className="flex items-start justify-between gap-3 border-b p-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{m.title}</div>
                    </div>
                    <button onClick={() => setTopicForm({ open: true, moduleId: m.id, editing: null })} className="text-xs text-muted-foreground hover:text-foreground">+ Topic</button>
                  </div>
                  {mTopics.length === 0 ? (
                    <p className="p-3 text-xs text-muted-foreground">No topics yet.</p>
                  ) : (
                    <ul className="divide-y">
                      {mTopics.map((t) => (
                        <li key={t.id} className="flex items-center gap-3 px-3 py-2 text-xs">
                          <div className="min-w-0 flex-1">
                            <div className="text-sm">{t.title}</div>
                            <div className="mt-0.5 text-muted-foreground">{t.status.replace("_", " ")}</div>
                            <Link
                              href={`/study?course=${encodeURIComponent(course.id)}&topic=${encodeURIComponent(t.id)}`}
                              className="mt-1 inline-block text-[10px] font-medium text-[var(--accent-primary)] hover:underline"
                            >
                              Study this topic
                            </Link>
                            {linkedNotes?.some((note) => note.topic_id === t.id) && (
                              <ul className="mt-2 space-y-1">
                                {linkedNotes
                                  .filter((note) => note.topic_id === t.id)
                                  .map((note) => (
                                    <li key={note.id}>
                                      <Link
                                        href={`/knowledge/view?id=${encodeURIComponent(note.id)}`}
                                        className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                                      >
                                        Note: {note.title}
                                      </Link>
                                    </li>
                                  ))}
                              </ul>
                            )}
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

      <section>
        <h2 className="mb-3 text-sm font-semibold">Lectures and notes</h2>
        {lectures?.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No lectures yet.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {lectures?.map((lecture) => {
              const lectureNotes = linkedNotes?.filter(
                (note) => note.lecture_id === lecture.id
              ) ?? [];
              return (
                <li key={lecture.id} className="space-y-2 p-3">
                  <div className="text-sm font-medium">{lecture.title}</div>
                  {lectureNotes.length > 0 ? (
                    <ul className="space-y-1">
                      {lectureNotes.map((note) => (
                        <li key={note.id}>
                          <Link
                            href={`/knowledge/view?id=${encodeURIComponent(note.id)}`}
                            className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                          >
                            Note: {note.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">No linked notes.</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Study sessions</h2>
        {sessions?.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No study sessions linked to this course yet.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {sessions
              ?.slice()
              .sort((a, b) => b.start_time.localeCompare(a.start_time))
              .slice(0, 5)
              .map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <div>
                    <div className="font-medium">
                      {session.topic_id
                        ? topics?.find((topic) => topic.id === session.topic_id)?.title ?? session.topic
                        : session.topic || session.subject}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(session.start_time).toLocaleDateString()}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {session.duration_minutes} min
                  </span>
                </li>
              ))}
          </ul>
        )}
      </section>

      {showEdit && <CourseFormDialog userId={course.user_id} initial={course} onClose={() => setShowEdit(false)} />}
      {moduleForm.open && <ModuleFormDialog userId={course.user_id} courseId={course.id} initial={moduleForm.editing} onClose={() => setModuleForm({ open: false, editing: null })} />}
      {topicForm.open && <TopicFormDialog userId={course.user_id} moduleId={topicForm.moduleId} initial={topicForm.editing} onClose={() => setTopicForm({ open: false, moduleId: "", editing: null })} />}
    </div>
  );
}
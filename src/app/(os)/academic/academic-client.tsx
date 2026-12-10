"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCourses, deleteCourse } from "@/lib/queries/academic";
import type { Course } from "@/lib/schemas/academic";
import { Button } from "@/components/ui/button";
import { CourseFormDialog } from "./course-form-dialog";

export function AcademicClient({
  initialCourses,
}: {
  initialCourses: Course[];
}) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);

  const { data: courses = initialCourses } = useQuery({
    queryKey: ["courses"],
    queryFn: fetchCourses,
    initialData: initialCourses,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["courses"] });

  const deleteMut = useMutation({
    mutationFn: deleteCourse,
    onSuccess: invalidate,
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Academic</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {courses.length} course{courses.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          New course
        </Button>
      </div>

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
                  href={`/academic/${c.id}`}
                  className="text-sm font-medium hover:underline"
                >
                  {c.title}
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {c.code && <span>{c.code}</span>}
                  {c.code && c.description && <span>·</span>}
                  {c.description && (
                    <span className="line-clamp-1">{c.description}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => {
                    setEditing(c);
                    setShowForm(true);
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Delete "${c.title}" and all its data?`))
                      deleteMut.mutate(c.id);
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

      {showForm && (
        <CourseFormDialog
          key={editing?.id ?? "new"}
          initial={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
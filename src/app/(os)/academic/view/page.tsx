import { Suspense } from "react";
import { CourseDetailClient } from "./course-detail-client";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-muted-foreground">Loading course...</div>}>
      <CourseDetailClient />
    </Suspense>
  );
}
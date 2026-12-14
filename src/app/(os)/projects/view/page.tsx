import { Suspense } from "react";
import { ProjectDetailClient } from "./project-detail-client";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-muted-foreground">Loading project...</div>}>
      <ProjectDetailClient />
    </Suspense>
  );
}
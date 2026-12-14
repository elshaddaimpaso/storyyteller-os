import { Suspense } from "react";
import { NoteDetailClient } from "./note-detail-client";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-muted-foreground">Loading note...</div>}>
      <NoteDetailClient />
    </Suspense>
  );
}
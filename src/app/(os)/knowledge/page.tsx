import { BookOpen } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Knowledge"
      description="A searchable personal library of notes, sources, ideas and learning material with tags, backlinks and full-text search."
      milestone="Milestone 4"
      icon={BookOpen}
    />
  );
}
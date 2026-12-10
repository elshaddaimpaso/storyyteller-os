import { Church } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export const instant = false;

export default function Page() {
  return (
    <ModulePlaceholder
      title="Spiritual Development"
      description="Private space for Scripture reading plans, bookmarks, prayer and reflection journal, and sermon notes."
      milestone="Milestone 5"
      icon={Church}
    />
  );
}
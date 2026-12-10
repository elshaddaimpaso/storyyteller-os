import { FolderKanban } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export const instant = false;

export default function Page() {
  return (
    <ModulePlaceholder
      title="Projects"
      description="Longer-running undertakings with objectives, milestones, tasks and end-of-project reviews."
      milestone="Milestone 3"
      icon={FolderKanban}
    />
  );
}
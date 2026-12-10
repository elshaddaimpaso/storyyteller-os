import { ListChecks } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Tasks"
      description="Unified task management with priority, due dates, projects and status — list, calendar and Kanban views."
      milestone="Milestone 3"
      icon={ListChecks}
    />
  );
}
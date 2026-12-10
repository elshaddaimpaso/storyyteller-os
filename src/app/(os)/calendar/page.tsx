import { Calendar } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Calendar"
      description="Events, recurring schedules and time blocks connected to academic assessments and project milestones."
      milestone="Milestone 3"
      icon={Calendar}
    />
  );
}
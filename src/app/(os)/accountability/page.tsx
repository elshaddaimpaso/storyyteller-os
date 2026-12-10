import { Activity } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export const instant = false;

export default function Page() {
  return (
    <ModulePlaceholder
      title="Accountability"
      description="Habits, commitments, daily and weekly reviews, and trend analysis — reflection without punitive streak mechanics."
      milestone="Milestone 5"
      icon={Activity}
    />
  );
}
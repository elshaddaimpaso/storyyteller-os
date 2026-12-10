import { Users } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export const instant = false;

export default function Page() {
  return (
    <ModulePlaceholder
      title="Relationships"
      description="Lightweight contact records, follow-up reminders and privacy-conscious notes. No surveillance."
      milestone="Milestone 5"
      icon={Users}
    />
  );
}
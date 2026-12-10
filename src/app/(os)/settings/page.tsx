import { Settings } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Settings"
      description="Profile, preferences, AI permissions, backup and export controls — bound to the authenticated owner."
      milestone="Milestone 2"
      icon={Settings}
    />
  );
}
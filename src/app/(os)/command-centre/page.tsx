import { LayoutDashboard } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Command Centre"
      description="A configurable overview of what matters today. This page will show today's priorities, overdue tasks, upcoming events and a weekly summary once the productivity and academic modules are implemented."
      milestone="Milestone 3"
      icon={LayoutDashboard}
    />
  );
}
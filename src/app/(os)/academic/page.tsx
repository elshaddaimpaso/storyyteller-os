import { GraduationCap } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Academic Management"
      description="Courses, modules, syllabus topics, lectures, assessments, revision sessions and knowledge-gap tracking."
      milestone="Milestone 4"
      icon={GraduationCap}
    />
  );
}
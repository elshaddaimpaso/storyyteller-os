import { Wallet } from "lucide-react";
import { ModulePlaceholder } from "@/components/desktop/module-placeholder";

export const instant = false;

export default function Page() {
  return (
    <ModulePlaceholder
      title="Finance"
      description="Basic personal finance tracking: transactions, categories, budgets and savings goals. Default currency MWK."
      milestone="Milestone 5"
      icon={Wallet}
    />
  );
}
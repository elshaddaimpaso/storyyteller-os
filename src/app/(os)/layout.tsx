import { TopBar } from "@/components/desktop/top-bar";
import { Sidebar } from "@/components/desktop/sidebar";
import { ContextPanel } from "@/components/desktop/context-panel";
import { Dock } from "@/components/desktop/dock";
import { AppLauncher } from "@/components/desktop/app-launcher";

export default function OSLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">{children}</main>
        <ContextPanel />
      </div>
      <Dock />
      <AppLauncher />
    </div>
  );
}
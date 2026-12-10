import { create } from "zustand";

type ShellState = {
  launcherOpen: boolean;
  sidebarCollapsed: boolean;
  setLauncherOpen: (open: boolean) => void;
  toggleLauncher: () => void;
  toggleSidebar: () => void;
};

export const useShell = create<ShellState>((set) => ({
  launcherOpen: false,
  sidebarCollapsed: false,
  setLauncherOpen: (launcherOpen) => set({ launcherOpen }),
  toggleLauncher: () => set((s) => ({ launcherOpen: !s.launcherOpen })),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
}));
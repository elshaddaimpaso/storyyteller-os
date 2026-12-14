"use client";

import { exportLocalDatabase } from "@/lib/local-db/export-db";
import { Button } from "@/components/ui/button";

export function ExportButton() {
  return (
    <Button
      variant="outline"
      className="border-white/10"
      onClick={() => exportLocalDatabase()}
    >
      Export all data (JSON)
    </Button>
  );
}
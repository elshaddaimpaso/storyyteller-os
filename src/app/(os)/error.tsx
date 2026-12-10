"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function OSError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service in a real production app
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
      <h2 className="text-lg font-semibold tracking-tight">
        Something went wrong in this module
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {error.message || "An unexpected error occurred."}
      </p>
      <Button onClick={() => reset()} variant="outline" className="mt-4">
        Try again
      </Button>
    </div>
  );
}
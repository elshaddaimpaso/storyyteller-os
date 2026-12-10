export default function OSLoading() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
      <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <p className="mt-4 text-sm text-muted-foreground">Loading module...</p>
    </div>
  );
}
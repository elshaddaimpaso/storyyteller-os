"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { removeAvatar, saveAvatar } from "@/app/(auth)/actions";

const CROP_SIZE = 224;
const OUTPUT_SIZE = 256;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type CropSource = {
  url: string;
  image: HTMLImageElement;
  width: number;
  height: number;
};

type Offset = { x: number; y: number };

function clampOffset(
  offset: Offset,
  width: number,
  height: number,
  zoom = 1,
): Offset {
  const scale = Math.max(CROP_SIZE / width, CROP_SIZE / height) * zoom;
  const maxX = Math.max(0, (width * scale - CROP_SIZE) / 2);
  const maxY = Math.max(0, (height * scale - CROP_SIZE) / 2);
  return {
    x: Math.max(-maxX, Math.min(maxX, offset.x)),
    y: Math.max(-maxY, Math.min(maxY, offset.y)),
  };
}

export function AvatarSettings({
  initialAvatarUrl,
}: {
  initialAvatarUrl: string | null;
}) {
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [source, setSource] = useState<CropSource | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dragRef = useRef<{ x: number; y: number; offset: Offset } | null>(null);
  const selectionRef = useRef(0);

  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source.url);
  }, [source]);

  const scale = source
    ? Math.max(CROP_SIZE / source.width, CROP_SIZE / source.height) * zoom
    : 1;
  const renderedWidth = source ? source.width * scale : CROP_SIZE;
  const renderedHeight = source ? source.height * scale : CROP_SIZE;

  function chooseFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file to continue.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Choose an image smaller than 5 MB.");
      return;
    }

    setSource(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    const selection = ++selectionRef.current;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      if (selection !== selectionRef.current) {
        URL.revokeObjectURL(url);
        return;
      }
      if (image.naturalWidth * image.naturalHeight > 25_000_000) {
        URL.revokeObjectURL(url);
        setError("Choose an image with dimensions under 25 megapixels.");
        return;
      }
      setSource({
        url,
        image,
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      if (selection === selectionRef.current) {
        setError("This image could not be opened. Try a different file.");
      }
    };
    image.src = url;
  }

  function saveCroppedAvatar() {
    if (!source) {
      setError("Choose an image before saving.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Your browser could not prepare the cropped image.");
      return;
    }

    const left = (CROP_SIZE - renderedWidth) / 2 + offset.x;
    const top = (CROP_SIZE - renderedHeight) / 2 + offset.y;
    const sourceSize = CROP_SIZE / scale;
    context.drawImage(
      source.image,
      -left / scale,
      -top / scale,
      sourceSize,
      sourceSize,
      0,
      0,
      OUTPUT_SIZE,
      OUTPUT_SIZE,
    );

    canvas.toBlob((blob) => {
      if (!blob) {
        setError("Your browser could not prepare the cropped image.");
        return;
      }
      const formData = new FormData();
      formData.set("avatar", blob, "profile.jpg");
      startTransition(async () => {
        const result = await saveAvatar(formData);
        if (result.error) {
          setError(result.error);
        } else {
          setAvatarUrl(result.avatarUrl ?? null);
          setSource(null);
          setError(null);
        }
      });
    }, "image/jpeg", 0.82);
  }

  function handleRemoveAvatar() {
    setError(null);
    startTransition(async () => {
      const result = await removeAvatar();
      if (result.error) {
        setError(result.error);
      } else {
        setAvatarUrl(null);
        setError(null);
      }
    });
  }

  return (
    <section aria-labelledby="profile-photo-heading">
      <h2 id="profile-photo-heading" className="mb-1 text-sm font-semibold">
        Profile photo
      </h2>
      <p className="mb-4 text-xs text-muted-foreground">
        Add a photo to show in the top bar. Drag and zoom to crop it.
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex size-16 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5">
          {avatarUrl ? (
            <div
              role="img"
              aria-label="Current profile photo"
              className="size-full bg-cover bg-center"
              style={{ backgroundImage: `url(${JSON.stringify(avatarUrl)})` }}
            />
          ) : (
            <ImagePlus className="size-5 text-muted-foreground" aria-hidden />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-4xl border border-border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted">
            <ImagePlus className="size-4" aria-hidden />
            {avatarUrl ? "Change photo" : "Choose photo"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                chooseFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {avatarUrl && (
            <Button
              type="button"
              variant="outline"
              className="border-white/10"
              disabled={isPending}
              onClick={handleRemoveAvatar}
            >
              <Trash2 className="size-4" aria-hidden />
              Remove
            </Button>
          )}
        </div>
      </div>

      {source && (
        <div className="mt-5 space-y-4">
          <div
            className="relative mx-auto size-56 touch-none overflow-hidden rounded-full border border-white/20 bg-black/40"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              dragRef.current = {
                x: event.clientX,
                y: event.clientY,
                offset,
              };
            }}
            onPointerMove={(event) => {
              if (!dragRef.current) return;
              setOffset(
                clampOffset(
                  {
                    x: dragRef.current.offset.x + event.clientX - dragRef.current.x,
                    y: dragRef.current.offset.y + event.clientY - dragRef.current.y,
                  },
                  source.width,
                  source.height,
                  zoom,
                ),
              );
            }}
            onPointerUp={() => {
              dragRef.current = null;
            }}
            onPointerCancel={() => {
              dragRef.current = null;
            }}
            onKeyDown={(event) => {
              const movement = event.shiftKey ? 20 : 5;
              const adjustment = {
                ArrowLeft: { x: -movement, y: 0 },
                ArrowRight: { x: movement, y: 0 },
                ArrowUp: { x: 0, y: -movement },
                ArrowDown: { x: 0, y: movement },
              }[event.key];
              if (!adjustment) return;
              event.preventDefault();
              setOffset(
                clampOffset(
                  { x: offset.x + adjustment.x, y: offset.y + adjustment.y },
                  source.width,
                  source.height,
                  zoom,
                ),
              );
            }}
            tabIndex={0}
            role="group"
            aria-label="Drag to reposition your profile photo crop"
            style={{
              backgroundImage: `url(${JSON.stringify(source.url)})`,
              backgroundPosition: `calc(50% + ${offset.x}px) calc(50% + ${offset.y}px)`,
              backgroundSize: `${renderedWidth}px ${renderedHeight}px`,
              backgroundRepeat: "no-repeat",
            }}
          >
          </div>

          <label className="block text-xs text-muted-foreground">
            Zoom
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => {
                const nextZoom = Number(event.target.value);
                setZoom(nextZoom);
                setOffset(
                  clampOffset(offset, source.width, source.height, nextZoom),
                );
              }}
              className="mt-2 block w-full accent-[var(--accent-primary)]"
            />
          </label>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-white/10"
              disabled={isPending}
              onClick={() => {
                setSource(null);
                setError(null);
              }}
            >
              Cancel
            </Button>
            <Button type="button" disabled={isPending} onClick={saveCroppedAvatar}>
              {isPending ? "Saving…" : "Save photo"}
            </Button>
          </div>
        </div>
      )}

      {isPending && !source && (
        <p className="mt-3 text-xs text-muted-foreground" role="status">
          Updating profile photo…
        </p>
      )}
      {error && (
        <p className="mt-3 text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

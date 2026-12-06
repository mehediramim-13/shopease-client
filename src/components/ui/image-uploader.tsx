"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export interface PendingImage {
  id: string;
  file: File;
  preview: string;
}

interface ImageUploaderProps {
  value: string[];
  onChange: (urls: string[]) => void;
  kind: "profile" | "product" | "shop";
  max?: number;
  uploadEndpoint?: string;
  label?: string;
}

const MAX = 5;

export function ImageUploader({
  value,
  onChange,
  kind,
  max = MAX,
  uploadEndpoint,
  label,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const accept = kind === "profile" ? "image/jpeg,image/png,image/webp" : "image/*";
  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

  const addFiles = (files: File[]) => {
    const remaining = max - pending.length;
    const accepted = files
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, Math.max(remaining, 0));
    const next = [
      ...pending,
      ...accepted.map((file) => ({
        id: `${file.name}-${file.size}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
      })),
    ].slice(0, max);
    setPending(next);
  };

  const removePending = (id: string) => {
    setPending((list) => {
      const target = list.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return list.filter((p) => p.id !== id);
    });
  };

  const movePending = (from: number, to: number) => {
    setPending((list) => {
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
      return next;
    });
  };

  const setMainPending = (index: number) => {
    const next = [...pending];
    const [item] = next.splice(index, 1);
    next.unshift(item);
    setPending(next);
  };

  const uploadAll = async () => {
    const endpoint =
      uploadEndpoint ?? (kind === "product" ? "/seller/products/12345/images" : "/uploads/images");
    setUploading(true);
    try {
      const results = await Promise.all(
        pending.map(async (p) => {
          const form = new FormData();
          form.append("images", p.file);
          const res = await fetch(`${apiBase}/api${endpoint}`, {
            method: "POST",
            credentials: "include",
            body: form,
          });
          if (!res.ok) throw new Error("Upload failed");
          const data = (await res.json()) as { url?: string };
          return data.url as string;
        }),
      );
      onChange([...value, ...results]);
      setPending([]);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "rounded-2xl border-2 border-dashed border-border bg-surface-2/60 p-6 text-center transition-colors",
          dragging && "border-primary bg-primary-soft/40",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(Array.from(e.dataTransfer.files));
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
      >
        <p className="text-sm font-medium">Drag &amp; drop images here or click to browse</p>
        <p className="mt-1 text-xs text-text-muted">JPG, PNG or WebP · up to {max} images</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </div>

      {pending.length > 0 ? (
        <ul className="space-y-2">
          {pending.map((p, index) => (
            <li
              key={p.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt={p.file.name} className="size-16 rounded-lg object-cover" />
              <span className="flex-1 truncate text-sm text-text-muted">{p.file.name}</span>
              <button type="button" onClick={() => movePending(index, index - 1)} className="text-sm text-text-muted">
                ↑
              </button>
              <button type="button" onClick={() => movePending(index, index + 1)} className="text-sm text-text-muted">
                ↓
              </button>
              <button type="button" onClick={() => setMainPending(index)} className="text-sm text-primary">
                Set main
              </button>
              <button type="button" onClick={() => removePending(p.id)} className="text-sm text-danger">
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {value.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {value.map((url, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`${url}-${index}`} src={url} alt={`Product image ${index + 1}`} className="size-16 rounded-lg object-cover" />
          ))}
        </div>
      ) : null}

      {pending.length > 0 ? (
        <button type="button" onClick={uploadAll} disabled={uploading} className={buttonVariants()}>
          {uploading ? "Uploading…" : `Upload ${pending.length} image${pending.length > 1 ? "s" : ""}`}
        </button>
      ) : null}

      {label ? <p className="text-xs text-text-muted">{label}</p> : null}
    </div>
  );
}

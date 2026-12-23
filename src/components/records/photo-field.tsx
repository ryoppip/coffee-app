"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const MAX_EDGE = 1600;

/**
 * 写真を長辺 1600px の JPEG に縮めてから送る。
 * 縮めることで送信が軽くなり、スマートフォンの写真に含まれる位置情報などのメタデータも取り除かれる。
 */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("blob");
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}

type Props = {
  /** 保存済みの写真(期限付き URL) */
  currentUrl?: string | null;
  error?: string;
};

export function PhotoField({ currentUrl = null, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [remove, setRemove] = useState(false);
  const [status, setStatus] = useState<"idle" | "working" | "failed">("idle");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) {
      setPreview(null);
      return;
    }
    setRemove(false);
    setStatus("working");
    let chosen = file;
    try {
      chosen = await shrink(file);
      const dt = new DataTransfer();
      dt.items.add(chosen);
      input.files = dt.files;
      setStatus("idle");
    } catch {
      // 縮められない画像はそのまま送る(サーバー側で形式と大きさを確かめる)
      setStatus("failed");
    }
    setPreview(URL.createObjectURL(chosen));
  };

  const clear = () => {
    if (inputRef.current) inputRef.current.value = "";
    setPreview(null);
    setStatus("idle");
  };

  const shown = preview ?? (remove ? null : currentUrl);

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="photo" className="text-sm tracking-[0.08em]">
        写真
      </label>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card border border-line bg-cream sm:w-56">
          {shown ? (
            <Image src={shown} alt="選んだ写真" fill unoptimized sizes="224px" className="object-cover" />
          ) : (
            <span className="bg-grid absolute inset-0 flex items-center justify-center font-mono text-[0.62rem] tracking-[0.2em] text-ink-muted uppercase">
              No photo
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <input
            ref={inputRef}
            id="photo"
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onChange}
            aria-describedby="photo-hint"
            className="text-xs file:mr-3 file:rounded-md file:border file:border-coffee file:bg-paper file:px-4 file:py-2 file:text-xs file:tracking-[0.1em] file:text-coffee hover:file:bg-coffee hover:file:text-ivory"
          />
          <p id="photo-hint" className="text-xs leading-relaxed text-ink-muted">
            JPEG・PNG・WebP。送信前に長辺 1600px に縮め、位置情報などは取り除きます。写真はあなただけが見られます。
          </p>
          {status === "working" ? <p className="text-xs text-ink-muted">写真を整えています…</p> : null}
          {status === "failed" ? <p className="text-xs text-ink-muted">この画像は縮められなかったため、そのまま送ります(4MB まで)。</p> : null}
          {preview ? (
            <button type="button" onClick={clear} className="self-start text-xs text-coffee underline underline-offset-4">
              選んだ写真を取り消す
            </button>
          ) : null}
          {currentUrl && !preview ? (
            <label className="flex items-center gap-2 text-xs text-ink-muted">
              <input type="checkbox" name="removePhoto" checked={remove} onChange={(e) => setRemove(e.target.checked)} className="accent-coffee" />
              保存済みの写真を削除する
            </label>
          ) : null}
          {error ? <p className="text-xs text-danger">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}

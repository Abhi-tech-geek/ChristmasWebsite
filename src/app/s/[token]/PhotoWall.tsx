"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { Photo } from "@/lib/server/data";
import { PHOTO_CAPTION_MAX } from "@/lib/party";
import { resizeForUpload } from "@/lib/resizeImage";
import { useToast } from "@/components/Toast";
import { playDing, unlockAudio } from "@/lib/sound";
import PhotoGrid from "@/components/PhotoGrid";
import { deleteMyPhotoAction, uploadPhotoAction } from "./actions";

/** Party day: everyone shares a photo of the gift they received. One photo per person. */
export default function PhotoWall({ token, participantId, initialPhotos }: {
  token: string; participantId: string; initialPhotos: Photo[];
}) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const mine = photos.find((p) => p.participantId === participantId);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = (f: File | null) => {
    setError(null);
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const reset = () => {
    pick(null);
    setCaption("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const upload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError(null);
    unlockAudio();
    startTransition(async () => {
      let blob: Blob;
      try {
        blob = await resizeForUpload(file);
      } catch {
        setError("Couldn't read that photo. Please try a JPG or PNG.");
        return;
      }
      const fd = new FormData();
      fd.append("photo", blob, "gift.jpg");
      fd.append("caption", caption);
      const res = await uploadPhotoAction(token, fd);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPhotos(res.photos);
      reset();
      toast("Photo added to the wall! 📸");
      playDing();
    });
  };

  const remove = () => {
    if (!confirm("Remove your photo from the wall?")) return;
    startTransition(async () => {
      const res = await deleteMyPhotoAction(token);
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      setPhotos(res.photos);
      toast("Photo removed.");
    });
  };

  return (
    <section className="card accent-green" aria-labelledby="wall-heading">
      <div className="card-head">
        <h2 id="wall-heading">📸 Gift photo wall</h2>
        <span className="pill">{photos.length}</span>
      </div>
      <p className="muted small">
        Show off the gift you got! Everyone in the exchange can see this wall. One photo each, and you can replace it anytime.
      </p>

      <form className="photo-upload" onSubmit={upload}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="photo-preview" src={preview} alt="Preview of your photo" />
        ) : null}
        <div className="field">
          <label htmlFor="photo-input">{mine ? "Replace my photo" : "Add my gift photo"}</label>
          <input ref={inputRef} id="photo-input" type="file" accept="image/jpeg,image/png,image/webp,image/*"
            onChange={(e) => pick(e.target.files?.[0] ?? null)} disabled={pending} />
        </div>
        {file && (
          <>
            <div className="field">
              <label htmlFor="photo-caption">Caption <span className="hint">(optional)</span></label>
              <input id="photo-caption" type="text" maxLength={PHOTO_CAPTION_MAX} value={caption}
                onChange={(e) => setCaption(e.target.value)} placeholder="e.g. Exactly the scarf I wanted! 🧣" />
            </div>
            <div className="row">
              <button type="submit" className="btn" disabled={pending}>{pending ? "Uploading…" : "📤 Upload photo"}</button>
              <button type="button" className="btn ghost" disabled={pending} onClick={reset}>Cancel</button>
            </div>
          </>
        )}
        {error && <div className="alert error" role="alert"><span aria-hidden="true">⚠️</span><span>{error}</span></div>}
      </form>

      <PhotoGrid
        photos={photos}
        action={(p) =>
          p.participantId === participantId ? (
            <button type="button" className="btn ghost danger small" disabled={pending} onClick={remove}>
              Remove my photo
            </button>
          ) : null
        }
      />
    </section>
  );
}

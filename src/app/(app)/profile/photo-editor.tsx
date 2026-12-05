"use client";

import { useState, useTransition, type ChangeEvent } from "react";
import { saveStep } from "@/app/profile/actions";
import Avatar from "@/components/avatar";
import { shrink } from "@/lib/image";
import { AVATARS, STEP_FIELDS, type Profile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/client";

// The welcome step that saves the avatar, accessory and color.
const AVATAR_STEP = STEP_FIELDS.findIndex((fields) => fields.includes("avatar"));

/** Changes the profile picture without going back through the welcome steps. */
export default function PhotoEditor({ profile, userId }: { profile: Profile; userId: string }) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState("");
  const busy = uploading || saving;

  function save(avatar: string) {
    setError("");
    startSaving(async () => {
      const result = await saveStep(AVATAR_STEP, { ...profile, avatar });
      if (result.error) setError(result.error);
    });
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      // Shrunk first, so full-size phone photos fit the 2 MB limit.
      const photo = await shrink(file);
      const path = `${userId}/${Date.now()}.jpg`;
      const { error } = await createClient().storage.from("avatars").upload(path, photo, { contentType: "image/jpeg" });
      if (error) setError("Couldn't upload that photo. Try again.");
      else save(path);
    } catch {
      setError("Couldn't read that picture. Try a JPG or PNG.");
    }
    setUploading(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 rounded-xl border border-white/20 text-sm font-medium">
        📷 Edit photo
      </button>
      {open && (
        <div className="flex flex-col gap-3 rounded-2xl bg-white/[.07] p-3">
          <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-dashed border-white/40 text-sm focus-within:ring-2 focus-within:ring-white">
            Upload a photo
            <input type="file" accept="image/*" onChange={upload} disabled={busy} className="sr-only" />
          </label>
          <div className="flex flex-wrap justify-center gap-2">
            {AVATARS.map((name) => (
              <button key={name} type="button" disabled={busy} aria-label={`${name} avatar`} aria-pressed={profile.avatar === `preset:${name}`} onClick={() => save(`preset:${name}`)} className="rounded-full aria-pressed:ring-2 aria-pressed:ring-white disabled:opacity-60">
                <Avatar avatar={`preset:${name}`} color={profile.color} className="size-11" />
              </button>
            ))}
          </div>
          <p role="status" className="text-center text-sm text-white/70">{busy ? "Saving…" : ""}</p>
          {error && <p role="alert" className="text-center text-sm text-pink-200">{error}</p>}
        </div>
      )}
    </div>
  );
}

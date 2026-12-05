"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { saveProfile } from "@/app/profile/actions";
import AlbumSwiper from "@/components/album-swiper";
import Avatar from "@/components/avatar";
import LoungeBackground from "@/components/lounge-background";
import ProfileCard from "@/components/profile-card";
import SongPicker from "@/components/song-picker";
import type { Album } from "@/lib/albums";
import { shrink } from "@/lib/image";
import {
  ACCESSORIES, AVATARS, BADGE_EMOJIS, BADGE_TEXT_LIMIT, COLORS, INTERESTS, MEMBERS,
  randomUsername, splitBadge, type Profile,
} from "@/lib/profile";
import { createClient } from "@/lib/supabase/client";

const field = "w-full rounded-xl border border-white/20 bg-white/[.06] px-4 py-2.5 text-base text-white placeholder:text-white/40 focus:border-pink-200 focus:outline-none";

// Stable, so it only runs when the dialog appears.
const openModal = (dialog: HTMLDialogElement | null) => {
  if (dialog && !dialog.open) dialog.showModal();
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[.05] p-3 sm:p-4">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Chips({ label, options, selected, onPick }: { label: string; options: string[]; selected: string[]; onPick: (option: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-white/70">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button key={option} type="button" aria-pressed={selected.includes(option)} onClick={() => onPick(option)} className="min-h-11 touch-manipulation rounded-full border border-white/20 bg-white/[.06] px-4 text-sm aria-pressed:border-pink-200 aria-pressed:bg-pink-400/40">
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Every part of a profile on one screen, saved together. */
export default function ProfileEditor({ userId, initial, albums }: { userId: string; initial: Profile; albums: Album[] }) {
  const router = useRouter();
  const [profile, setProfile] = useState(() => ({
    ...initial,
    // An album that has since been removed couldn't be unticked, and would block saving.
    favorite_albums: initial.favorite_albums.filter((name) => albums.some((album) => album.name === name)),
  }));
  const [emoji, setEmoji] = useState(() => splitBadge(initial.badge).emoji);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [swiping, setSwiping] = useState(false);
  const [saving, startSaving] = useTransition();
  const badgeText = splitBadge(profile.badge).text;

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setError("");
    setProfile((p) => ({ ...p, [key]: value }));
  };
  const toggle = (key: "biases" | "bias_wreckers" | "interests" | "favorite_albums", item: string) =>
    set(key, profile[key].includes(item) ? profile[key].filter((i) => i !== item) : [...profile[key], item]);
  const setBadge = (nextEmoji: string, text: string) => {
    setEmoji(nextEmoji);
    set("badge", text ? `${nextEmoji} ${text}` : "");
  };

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
      else set("avatar", path);
    } catch {
      setError("Couldn't read that picture. Try a JPG or PNG.");
    }
    setUploading(false);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    startSaving(async () => {
      const result = await saveProfile(profile);
      if (result.error) setError(result.error);
      else router.push("/profile");
    });
  }

  return (
    // Enter in a text field shouldn't save a half-edited profile.
    <form onSubmit={save} onKeyDown={(e) => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault(); }} noValidate className="mx-auto flex max-w-xl flex-col gap-3">
      <div className="flex items-center gap-2">
        <Link href="/profile" aria-label="Back to your profile" className="flex size-11 items-center justify-center text-2xl">‹</Link>
        <h1 className="text-xl font-semibold">Edit profile</h1>
      </div>
      <ProfileCard profile={profile} compact />

      <Section title="Identity">
        <label className="text-sm text-white/70">
          Username
          <span className="mt-1.5 flex gap-2">
            <input value={profile.username} onChange={(e) => set("username", e.target.value.toLowerCase())} maxLength={20} autoCapitalize="none" autoComplete="off" spellCheck={false} className={field} />
            <button type="button" onClick={() => set("username", randomUsername())} aria-label="Suggest a random username" className="min-w-12 shrink-0 rounded-xl border border-white/20 text-xl">🎲</button>
          </span>
        </label>
        <label className="text-sm text-white/70">
          Display name
          <input value={profile.display_name} onChange={(e) => set("display_name", e.target.value)} maxLength={50} autoComplete="nickname" className={`${field} mt-1.5`} />
        </label>
      </Section>

      <Section title="Look">
        <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-dashed border-white/40 text-sm focus-within:ring-2 focus-within:ring-white">
          {uploading ? "Uploading…" : "📷 Upload a photo"}
          <input type="file" accept="image/*" onChange={upload} disabled={uploading} className="sr-only" />
        </label>
        <div className="flex flex-wrap justify-center gap-2">
          {AVATARS.map((name) => (
            <button key={name} type="button" aria-label={`${name} avatar`} aria-pressed={profile.avatar === `preset:${name}`} onClick={() => set("avatar", `preset:${name}`)} className="rounded-full aria-pressed:ring-2 aria-pressed:ring-white">
              <Avatar avatar={`preset:${name}`} color={profile.color} className="size-11" />
            </button>
          ))}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm text-white/70">Signature color</legend>
          <div className="flex justify-between gap-1">
            {COLORS.map((color) => (
              <button key={color} type="button" aria-label={`Color ${color}`} aria-pressed={profile.color === color} onClick={() => set("color", color)} className="aspect-square max-w-11 flex-1 rounded-full border-2 border-transparent aria-pressed:border-white" style={{ background: color }} />
            ))}
          </div>
        </fieldset>
        <Chips label="Accessory" options={ACCESSORIES} selected={[profile.accessory]} onPick={(name) => set("accessory", name)} />
      </Section>

      <Section title="Badge">
        <label className="text-sm text-white/70">
          Describe yourself in a few words
          <input value={badgeText} onChange={(e) => setBadge(emoji, e.target.value)} maxLength={BADGE_TEXT_LIMIT} autoComplete="off" placeholder="e.g. sleepy but loyal" className={`${field} mt-1.5`} />
        </label>
        <div role="group" aria-label="Badge emoji" className="grid grid-cols-7 justify-items-center gap-1.5 sm:grid-cols-10">
          {BADGE_EMOJIS.map((item) => (
            <button key={item} type="button" aria-pressed={emoji === item} onClick={() => setBadge(item, badgeText)} className="aspect-square w-full max-w-11 rounded-full border border-white/20 bg-white/[.06] text-xl aria-pressed:border-pink-200 aria-pressed:bg-pink-400/40">
              {item}
            </button>
          ))}
        </div>
      </Section>

      <Section title="ENHYPEN">
        <Chips label="Biases (at least one)" options={MEMBERS} selected={profile.biases} onPick={(m) => toggle("biases", m)} />
        <Chips label="Bias wreckers" options={MEMBERS} selected={profile.bias_wreckers} onPick={(m) => toggle("bias_wreckers", m)} />
      </Section>

      <Section title="Favorite albums">
        {profile.favorite_albums.length ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {albums.filter(({ name }) => profile.favorite_albums.includes(name)).map(({ name, cover }) => (
              <li key={name} className="flex min-w-0 flex-col gap-1 text-center text-xs">
                <span className="relative block aspect-square w-full overflow-hidden rounded-lg bg-white/10">
                  {cover && <Image src={`/assets/albums/${cover}`} alt="" fill sizes="(min-width: 640px) 130px, 30vw" className="object-cover" />}
                </span>
                <span className="line-clamp-2 break-words">{name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-white/70">No favorites yet.</p>
        )}
        <button type="button" onClick={() => setSwiping(true)} className="min-h-11 rounded-xl border border-dashed border-white/40 text-sm">♥ Swipe to choose albums</button>
        {swiping && (
          <dialog ref={openModal} onClose={() => setSwiping(false)} aria-label="Choose your favorite albums" className="m-0 h-dvh max-h-none w-full max-w-none bg-[#14082e] text-white">
            {/* The swiper paints each album's backdrop onto this. */}
            <div data-backdrop className="relative isolate flex min-h-full flex-col items-center justify-center gap-3 overflow-hidden p-4 [text-shadow:0_1px_8px_rgba(0,0,0,.75)]">
              <LoungeBackground />
              <h2 className="text-xl font-semibold">Your favorite albums</h2>
              <div className="w-full max-w-md">
                <AlbumSwiper albums={albums} selected={profile.favorite_albums} onChange={(names) => set("favorite_albums", names)} />
              </div>
              <button type="button" onClick={() => setSwiping(false)} className="min-h-12 w-full max-w-xs shrink-0 rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 font-medium">Done</button>
            </div>
          </dialog>
        )}
      </Section>

      <Section title="Songs on repeat">
        <SongPicker selected={profile.favorite_songs} onChange={(songs) => set("favorite_songs", songs)} />
      </Section>

      <Section title="Interests">
        <Chips label="What are you here for?" options={INTERESTS} selected={profile.interests} onPick={(i) => toggle("interests", i)} />
      </Section>

      <div className="sticky bottom-0 -mx-4 bg-[#14082e]/90 px-4 py-3 backdrop-blur-xl md:mx-0 md:rounded-t-2xl">
        <p role="alert" className="mb-2 text-center text-sm text-pink-200 empty:hidden">{error}</p>
        <button type="submit" disabled={saving || uploading} className="min-h-12 w-full rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 font-medium disabled:opacity-60">
          {saving ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}

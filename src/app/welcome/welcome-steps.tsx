"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent, type TouchEvent } from "react";
import { saveProfile, saveStep } from "@/app/profile/actions";
import Avatar from "@/components/avatar";
import ProfileCard from "@/components/profile-card";
import SongPicker from "@/components/song-picker";
import {
  ACCESSORIES, ALBUMS, ALBUM_COVERS, AVATARS, BADGE_EMOJIS, BADGE_TEXT_LIMIT, COLORS, ERAS, INTERESTS, MEMBERS,
  USERNAME_PATTERN, randomUsername, splitBadge, type Profile,
} from "@/lib/profile";
import { createClient } from "@/lib/supabase/client";

const field =
  "w-full rounded-xl border border-white/20 bg-white/[.06] px-4 py-2.5 text-base text-white placeholder:text-white/40 focus:border-pink-200 focus:outline-none [&>option]:text-black";
const primary = "rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 px-4 py-3 font-medium disabled:opacity-60";

const TITLES = ["Choose your identity", "Create your look", "Make your badge", "Choose your bias", "Pick your favorite album", "Eras and songs", "Find your people"];
const LOUNGE = TITLES.length;
// A short celebration plays after this step, before the ENHYPEN questions.
const BADGE_STEP = 2;
const PHOTO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${active ? "border-pink-200 bg-pink-400/40" : "border-white/20 bg-white/[.06] hover:bg-white/[.12]"}`}
    >
      {children}
    </button>
  );
}

function MemberPicker({ label, selected, onToggle }: { label: string; selected: string[]; onToggle: (member: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-white/80">{label}</legend>
      <div className="grid grid-cols-4 gap-2">
        {MEMBERS.map((member) => {
          const active = selected.includes(member);
          return (
            <button
              key={member}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(member)}
              className={`relative flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 text-xs transition ${active ? "border-pink-200 bg-pink-400/30" : "border-white/15 bg-white/[.05] hover:bg-white/[.1]"}`}
            >
              <span aria-hidden className={`flex size-10 items-center justify-center rounded-full text-base font-semibold ${active ? "bg-gradient-to-br from-pink-500 to-violet-500" : "bg-white/10"}`}>
                {active ? "♥" : member[0]}
              </span>
              {member}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function AlbumPicker({ selected, onSelect }: { selected: string; onSelect: (album: string) => void }) {
  return (
    <fieldset>
      <legend className="sr-only">Favorite album</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ALBUMS.map((album) => {
          const active = selected === album;
          const cover = ALBUM_COVERS[album];
          return (
            <button
              key={album}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? "" : album)}
              className={`relative rounded-2xl border p-1.5 text-left transition hover:-translate-y-1 ${active ? "border-pink-200 bg-pink-400/30 shadow-[0_0_20px_rgba(249,168,212,.45)]" : "border-white/15 bg-white/[.05]"}`}
            >
              <span className="relative block aspect-square overflow-hidden rounded-xl">
                {cover ? (
                  <Image src={`/assets/albums/${cover}`} alt="" fill sizes="(min-width: 640px) 130px, 45vw" className="object-cover" />
                ) : (
                  <span aria-hidden className="flex size-full items-center justify-center bg-gradient-to-br from-indigo-900 via-violet-800 to-pink-700 p-2 text-center text-sm font-semibold uppercase tracking-widest">
                    {album}
                  </span>
                )}
              </span>
              <span className="mt-1.5 block px-1 pb-0.5 text-xs leading-tight">{album}</span>
              {active && (
                <span aria-hidden className="pop-in absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full bg-pink-500 text-sm shadow-lg">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-white/80">{label}</legend>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </fieldset>
  );
}

export default function WelcomeSteps({ userId, initial, startStep }: { userId: string; initial: Profile; startStep: number }) {
  const router = useRouter();
  const [step, setStep] = useState(() => Math.min(startStep, TITLES.length - 1));
  const [profile, setProfile] = useState(initial);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();
  const [forward, setForward] = useState(true);
  const [cheering, setCheering] = useState(false);
  const [emoji, setEmoji] = useState(() => splitBadge(initial.badge).emoji);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const badgeText = splitBadge(profile.badge).text;

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setError("");
    setProfile((p) => ({ ...p, [key]: value }));
  };
  const toggle = (key: "biases" | "bias_wreckers" | "interests", item: string) =>
    set(key, profile[key].includes(item) ? profile[key].filter((i) => i !== item) : [...profile[key], item]);

  const setBadge = (nextEmoji: string, text: string) => {
    setEmoji(nextEmoji);
    set("badge", text ? `${nextEmoji} ${text}` : "");
  };

  function back() {
    setError("");
    setForward(false);
    setStep(step - 1);
  }

  // Swipe left for the next step, right to go back.
  function swipeStart(event: TouchEvent) {
    const { clientX: x, clientY: y } = event.touches[0];
    // Dragging inside a text field moves the cursor, so leave it alone.
    touch.current = (event.target as HTMLElement).closest("input, select") ? null : { x, y };
  }
  function swipeEnd(event: TouchEvent<HTMLFormElement>) {
    const start = touch.current;
    touch.current = null;
    if (!start || pending || uploading) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) event.currentTarget.requestSubmit();
    else if (step > 0) back();
  }

  function continueToBias() {
    setCheering(false);
    setForward(true);
    setStep(BADGE_STEP + 1);
  }

  useEffect(() => {
    if (!cheering) return;
    const timer = setTimeout(() => {
      setCheering(false);
      setForward(true);
      setStep(BADGE_STEP + 1);
    }, 4000);
    return () => clearTimeout(timer);
  }, [cheering]);

  function enter() {
    router.push("/home");
  }

  // Step 5: let the animation play, then head to the home screen.
  useEffect(() => {
    if (step !== LOUNGE) return;
    const timer = setTimeout(() => router.push("/home"), 3200);
    // Next keeps hidden pages alive, so start over if the user comes back.
    return () => {
      clearTimeout(timer);
      setStep(0);
    };
  }, [step, router]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const extension = PHOTO_TYPES[file.type];
    if (!extension || file.size > 2 * 1024 * 1024) return setError("Use a PNG, JPG or WebP photo under 2 MB.");

    setUploading(true);
    setError("");
    const path = `${userId}/${Date.now()}.${extension}`;
    const { error: failed } = await createClient().storage.from("avatars").upload(path, file);
    setUploading(false);
    if (failed) setError("Couldn't upload that photo. Try again.");
    else set("avatar", path);
  }

  function next(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (step === 0 && !USERNAME_PATTERN.test(profile.username)) {
      return setError("Usernames are 3–20 letters, numbers or underscores.");
    }
    if (step === 0 && !profile.display_name.trim()) return setError("Tell us what to call you.");
    if (step === 3 && !profile.biases.length) return setError("Choose at least one bias.");

    startTransition(async () => {
      // Each step is stored as soon as it's done, so nothing is lost on leaving.
      const result = step === TITLES.length - 1 ? await saveProfile(profile) : await saveStep(step, profile);
      if (result.error) return setError(result.error);
      if (step === BADGE_STEP) return setCheering(true);
      setForward(true);
      setStep(step + 1);
    });
  }

  if (cheering) {
    return (
      <div role="status" className="relative flex flex-col items-center gap-4 overflow-hidden py-10 text-center">
        {["left-4 top-6", "right-6 top-2", "left-3 bottom-32", "right-4 bottom-24", "left-1/2 top-0"].map((position, i) => (
          <span key={position} aria-hidden className={`twinkle absolute ${position} text-2xl text-amber-300`} style={{ animationDelay: `${i * 0.25}s` }}>
            ✦
          </span>
        ))}
        <span className="pop-in">
          <Avatar avatar={profile.avatar} accessory={profile.accessory} color={profile.color} className="size-36" />
        </span>
        <h1 className="text-2xl font-semibold">Yay, your profile is set up!</h1>
        <p className="text-white/70">Now we need to know more about your ENHYPEN interests, ENGENE.</p>
        <button type="button" onClick={continueToBias} className={primary}>
          Let&apos;s go
        </button>
      </div>
    );
  }

  if (step === LOUNGE) {
    return (
      <div role="status" className="relative flex flex-col items-center gap-4 overflow-hidden py-10 text-center">
        {["left-4 top-6", "right-6 top-2", "left-3 bottom-44", "right-4 bottom-32", "left-1/2 top-0"].map((position, i) => (
          <span key={position} aria-hidden className={`twinkle absolute ${position} text-2xl text-amber-300`} style={{ animationDelay: `${i * 0.25}s` }}>
            ✦
          </span>
        ))}
        <span className="pop-in">
          <Avatar avatar={profile.avatar} accessory={profile.accessory} color={profile.color} className="size-36" />
        </span>
        <h1 className="text-2xl font-semibold">Welcome to the lounge, {profile.display_name}.</h1>
        <p className="text-white/70">Your universe is getting ready…</p>
        <button type="button" onClick={enter} className={primary}>
          Enter now
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={next} onTouchStart={swipeStart} onTouchEnd={swipeEnd} noValidate className="flex flex-col gap-4 overflow-x-clip">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[.2em] text-pink-200">Step {step + 1} of {TITLES.length + 1}</p>
        <h1 className="mt-1 text-2xl font-semibold">{TITLES[step]}</h1>
        <div aria-hidden className="mt-2 flex justify-center gap-2">
          {[...TITLES, "Enter the lounge"].map((title, i) => (
            <span key={title} className={i <= step ? "text-amber-300" : "text-white/25"}>✦</span>
          ))}
        </div>
      </div>

      {step <= BADGE_STEP ? (
        <ProfileCard profile={profile} />
      ) : (
        // Their profile is made, so it shrinks to a small tag and the questions take over.
        <div className="flex items-center gap-2 self-center rounded-full border bg-white/[.07] py-1.5 pl-2 pr-4" style={{ borderColor: profile.color }}>
          <Avatar avatar={profile.avatar} accessory={profile.accessory} color={profile.color} className="size-9" />
          <span className="max-w-40 truncate text-sm font-medium">{profile.display_name}</span>
          <span className="text-xs text-white/60">· ENGENE</span>
        </div>
      )}

      {/* The key replays the slide on every step; the card above stays put. */}
      <div key={step} className={`flex flex-col gap-4 ${forward ? "slide-from-right" : "slide-from-left"}`}>
      {step === 0 && (
        <>
          <label className="text-sm text-white/80">
            Give yourself an ENGENE identity.
            <span className="mt-1.5 flex gap-2">
              <input value={profile.username} onChange={(e) => set("username", e.target.value.toLowerCase())} maxLength={20} autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="username" className={field} />
              <button type="button" onClick={() => set("username", randomUsername())} className="shrink-0 rounded-xl border border-white/20 px-3" aria-label="Suggest a random username" title="Surprise me">
                🎲
              </button>
            </span>
          </label>
          <label className="text-sm text-white/80">
            What should everyone call you?
            <input value={profile.display_name} onChange={(e) => set("display_name", e.target.value)} maxLength={50} autoComplete="nickname" placeholder="Display name" className={`${field} mt-1.5`} />
          </label>
        </>
      )}

      {step === 1 && (
        <>
          <Group label="Pick an avatar or upload a photo">
            {AVATARS.map((name) => (
              <button key={name} type="button" aria-label={`${name} avatar`} aria-pressed={profile.avatar === `preset:${name}`} onClick={() => set("avatar", `preset:${name}`)} className="rounded-full aria-pressed:ring-2 aria-pressed:ring-white">
                <Avatar avatar={`preset:${name}`} color={profile.color} className="size-11" />
              </button>
            ))}
            <label className="cursor-pointer rounded-full border border-dashed border-white/40 px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-white">
              {uploading ? "Uploading…" : "＋ Photo"}
              <input type="file" accept={Object.keys(PHOTO_TYPES).join(",")} onChange={upload} className="sr-only" />
            </label>
          </Group>
          <Group label="Accessory">
            {ACCESSORIES.map((name) => (
              <Chip key={name} active={profile.accessory === name} onClick={() => set("accessory", name)}>{name}</Chip>
            ))}
          </Group>
          <Group label="Your signature color">
            {COLORS.map((color) => (
              <button key={color} type="button" aria-label={`Color ${color}`} aria-pressed={profile.color === color} onClick={() => set("color", color)} className="size-8 rounded-full border-2 border-transparent aria-pressed:border-white aria-pressed:scale-110" style={{ background: color }} />
            ))}
          </Group>
        </>
      )}

      {step === 2 && (
        <>
          <label className="text-sm text-white/80">
            Describe yourself in a few words.
            <input value={badgeText} onChange={(e) => setBadge(emoji, e.target.value)} maxLength={BADGE_TEXT_LIMIT} autoComplete="off" placeholder="e.g. sleepy but loyal" className={`${field} mt-1.5`} />
            <span className="mt-1 block text-right text-xs text-white/50">{badgeText.length}/{BADGE_TEXT_LIMIT}</span>
          </label>
          <Group label="Pick an emoji">
            {BADGE_EMOJIS.map((item) => (
              <button key={item} type="button" aria-pressed={emoji === item} onClick={() => setBadge(item, badgeText)} className="size-10 rounded-full border border-white/20 bg-white/[.06] text-xl aria-pressed:border-pink-200 aria-pressed:bg-pink-400/40">
                {item}
              </button>
            ))}
          </Group>
        </>
      )}

      {step === 3 && (
        <>
          <MemberPicker label="Who's your bias? Pick one or more." selected={profile.biases} onToggle={(m) => toggle("biases", m)} />
          <MemberPicker label="And your bias wreckers? Pick as many as you like." selected={profile.bias_wreckers} onToggle={(m) => toggle("bias_wreckers", m)} />
        </>
      )}

      {step === 4 && <AlbumPicker selected={profile.favorite_album} onSelect={(album) => set("favorite_album", album)} />}

      {step === 5 && (
        <>
          <Group label="Favorite era">
            {ERAS.map((era) => (
              <Chip key={era} active={profile.favorite_era === era} onClick={() => set("favorite_era", profile.favorite_era === era ? "" : era)}>{era}</Chip>
            ))}
          </Group>
          <SongPicker selected={profile.favorite_songs} onChange={(songs) => set("favorite_songs", songs)} />
        </>
      )}

      {step === 6 && (
        <Group label="What are you here for?">
          {INTERESTS.map((interest) => (
            <Chip key={interest} active={profile.interests.includes(interest)} onClick={() => toggle("interests", interest)}>{interest}</Chip>
          ))}
        </Group>
      )}

      </div>

      <p role="alert" className="min-h-5 text-center text-sm text-pink-200">{error}</p>

      <button type="submit" disabled={pending || uploading} className={primary}>
        {pending ? "One moment…" : step === TITLES.length - 1 ? "Enter the lounge" : "Next"}
      </button>
      {step > 0 && (
        <button type="button" onClick={back} className="text-sm text-white/70 underline underline-offset-4">
          Back
        </button>
      )}
    </form>
  );
}

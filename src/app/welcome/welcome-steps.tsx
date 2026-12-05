"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent, type TouchEvent } from "react";
import { saveProfile, saveStep } from "@/app/profile/actions";
import AlbumSwiper from "@/components/album-swiper";
import Avatar from "@/components/avatar";
import ProfileCard from "@/components/profile-card";
import SongPicker from "@/components/song-picker";
import {
  ACCESSORIES, AVATARS, BADGE_EMOJIS, BADGE_TEXT_LIMIT, COLORS, ERAS, INTERESTS, MEMBERS, MEMBER_NICKNAMES,
  USERNAME_PATTERN, randomUsername, splitBadge, type Profile,
} from "@/lib/profile";
import type { Album } from "@/lib/albums";
import { createClient } from "@/lib/supabase/client";

const field =
  "w-full rounded-xl border border-white/20 bg-white/[.06] px-4 py-2.5 text-base text-white placeholder:text-white/40 focus:border-pink-200 focus:outline-none [&>option]:text-black";
const primary = "rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 px-4 py-3 font-medium disabled:opacity-60";

const TITLES = ["Choose your identity", "Create your look", "Make your badge", "Who has your heart?", "The plot twist ✦", "Your favorite albums", "Your favorite era", "Songs on repeat", "Find your people"];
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
      className={`min-h-11 rounded-full border px-4 text-[0.95rem] transition active:scale-95 ${active ? "border-pink-200 bg-pink-400/40" : "border-white/20 bg-white/[.06] hover:bg-white/[.12]"}`}
    >
      {children}
    </button>
  );
}

function MemberPicker({ label, selected, onToggle }: { label: string; selected: string[]; onToggle: (member: string) => void }) {
  return (
    <fieldset>
      <legend className="mx-auto mb-3 text-balance text-center text-base text-white/85">{label}</legend>
      <div className="flex flex-wrap justify-center gap-2.5 px-1.5">
        {MEMBERS.map((member, i) => {
          const active = selected.includes(member);
          const file = member.toLowerCase().replace("-", "");
          return (
            <button
              key={member}
              type="button"
              aria-label={member}
              aria-pressed={active}
              onClick={() => onToggle(member)}
              className={`group relative h-[clamp(6rem,17dvh,9.5rem)] w-[calc(33.333%-0.4375rem)] touch-manipulation select-none rounded-2xl border-2 transition duration-300 [perspective:600px] hover:-translate-y-1 active:scale-95 ${active ? "member-selected border-amber-300" : "member-glow border-white/15"}`}
              style={{ animationDelay: `${i * -0.4}s` }}
            >
              {/* Shows their back until hovered or picked, then turns around. */}
              <span className={`absolute inset-0 transition-transform duration-700 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)] group-focus-visible:[transform:rotateY(180deg)] motion-reduce:transition-none ${active ? "[transform:rotateY(180deg)]" : ""}`}>
                <span className="absolute inset-0 overflow-hidden rounded-[0.875rem] [backface-visibility:hidden]">
                  <Image src={`/assets/bias/${file}_back.jpeg`} alt="" fill sizes="(min-width: 480px) 130px, 30vw" className="object-cover object-top" />
                </span>
                <span className="absolute inset-0 overflow-hidden rounded-[0.875rem] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  <Image src={`/assets/bias/${file}_front.jpeg`} alt="" fill loading="eager" sizes="(min-width: 480px) 130px, 30vw" className="object-cover object-top" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-0.5 pb-0.5 pt-2 text-center">
                    <span className="block text-[0.95rem] font-semibold leading-tight">{member}</span>
                    <span className="block text-[0.7rem] leading-tight text-amber-200">{MEMBER_NICKNAMES[member]}</span>
                  </span>
                </span>
              </span>
              {active && (
                <span aria-hidden className="pop-in absolute -right-2 -top-2 flex size-7 items-center justify-center text-center leading-7 rounded-full bg-gradient-to-br from-amber-300 to-violet-500 text-sm shadow-lg">
                  ★
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Arrow({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[0.95rem] text-white/85">{label}</legend>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </fieldset>
  );
}

export default function WelcomeSteps({ albums, userId, initial, startStep }: { albums: Album[]; userId: string; initial: Profile; startStep: number }) {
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
    touch.current = (event.target as HTMLElement).closest("input, select, [data-no-swipe]") ? null : { x, y };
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

  // A new step starts at the top, even if the last one was scrolled down.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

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
    <form onSubmit={next} onTouchStart={swipeStart} onTouchEnd={swipeEnd} noValidate className="flex flex-col gap-3 overflow-x-clip">
      <div className="relative min-h-11 px-12 text-center">
        {step > 0 && (
          <button type="button" onClick={back} aria-label="Back" title="Back" className="absolute left-0 top-0 flex size-11 items-center justify-center rounded-full border border-white/25 bg-black/30 active:scale-90">
            <Arrow path="M15 5l-7 7 7 7" />
          </button>
        )}
        <button
          type="submit"
          disabled={pending || uploading}
          aria-label={step === TITLES.length - 1 ? "Enter the lounge" : "Next"}
          title={step === TITLES.length - 1 ? "Enter the lounge" : "Next"}
          className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-violet-500 shadow-lg active:scale-90 disabled:animate-pulse disabled:opacity-60"
        >
          <Arrow path={step === TITLES.length - 1 ? "M5 13l5 5 9-11" : "M9 5l7 7-7 7"} />
        </button>
        <p className="text-[0.8rem] uppercase tracking-[.2em] text-pink-200">Step {step + 1} of {TITLES.length + 1}</p>
        <h1 className="text-[1.35rem] font-semibold leading-snug">{TITLES[step]}</h1>
        <div aria-hidden className="flex justify-center gap-1.5 text-xs">
          {[...TITLES, "Enter the lounge"].map((title, i) => (
            <span key={title} className={i <= step ? "text-amber-300" : "text-white/25"}>✦</span>
          ))}
        </div>
      </div>

      {step <= BADGE_STEP ? (
        <ProfileCard profile={profile} compact />
      ) : step < TITLES.length - 1 ? null : (
        // The questions need the whole screen. On the last one their profile is made, so it shrinks to a small tag and the questions take over.
        <div className="flex items-center gap-2 self-center rounded-full border bg-white/[.07] py-1.5 pl-2 pr-4" style={{ borderColor: profile.color }}>
          <Avatar avatar={profile.avatar} accessory={profile.accessory} color={profile.color} className="size-9" />
          <span className="max-w-40 truncate text-sm font-medium">{profile.display_name}</span>
          <span className="text-xs text-white/60">· ENGENE</span>
        </div>
      )}

      {/* The key replays the slide on every step; the card above stays put. */}
      <div key={step} className={`flex flex-col gap-3 ${forward ? "slide-from-right" : "slide-from-left"}`}>
      {step === 0 && (
        <>
          <label className="text-[0.95rem] text-white/85">
            Give yourself an ENGENE identity.
            <span className="mt-1.5 flex gap-2">
              <input value={profile.username} onChange={(e) => set("username", e.target.value.toLowerCase())} maxLength={20} autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="username" className={field} />
              <button type="button" onClick={() => set("username", randomUsername())} className="min-w-12 shrink-0 rounded-xl border border-white/20 text-xl" aria-label="Suggest a random username" title="Surprise me">
                🎲
              </button>
            </span>
          </label>
          <label className="text-[0.95rem] text-white/85">
            What should everyone call you?
            <input value={profile.display_name} onChange={(e) => set("display_name", e.target.value)} maxLength={50} autoComplete="nickname" placeholder="Display name" className={`${field} mt-1.5`} />
          </label>
        </>
      )}

      {step === 1 && (
        <>
          {/* Right under the card, so the color change is seen as it happens. */}
          <Group label="Your signature color">
            <div className="flex w-full justify-between gap-1">
              {COLORS.map((color) => (
                <button key={color} type="button" aria-label={`Color ${color}`} aria-pressed={profile.color === color} onClick={() => set("color", color)} className="aspect-square max-w-11 flex-1 rounded-full border-2 border-transparent transition active:scale-95 aria-pressed:scale-110 aria-pressed:border-white" style={{ background: color }} />
              ))}
            </div>
          </Group>
          <Group label="Pick an avatar or upload a photo">
            <div className="grid w-full grid-cols-7 justify-items-center gap-1">
            {AVATARS.map((name) => (
              <button key={name} type="button" aria-label={`${name} avatar`} aria-pressed={profile.avatar === `preset:${name}`} onClick={() => set("avatar", `preset:${name}`)} className="rounded-full aria-pressed:ring-2 aria-pressed:ring-white">
                <Avatar avatar={`preset:${name}`} color={profile.color} className="size-10" />
              </button>
            ))}
            <label className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-dashed border-white/40 text-xl focus-within:ring-2 focus-within:ring-white">
              <span aria-hidden>{uploading ? "…" : "📷"}</span>
              <input type="file" aria-label="Upload a photo" accept={Object.keys(PHOTO_TYPES).join(",")} onChange={upload} className="sr-only" />
            </label>
            </div>
          </Group>
          <Group label="Accessory">
            <div className="flex w-full justify-between gap-1 [&_button]:px-2 [&_button]:text-[0.8rem]">
            {ACCESSORIES.map((name) => (
              <Chip key={name} active={profile.accessory === name} onClick={() => set("accessory", name)}>{name}</Chip>
            ))}
            </div>
          </Group>
        </>
      )}

      {step === 2 && (
        <>
          <label className="text-[0.95rem] text-white/85">
            Describe yourself in a few words.
            <input value={badgeText} onChange={(e) => setBadge(emoji, e.target.value)} maxLength={BADGE_TEXT_LIMIT} autoComplete="off" placeholder="e.g. sleepy but loyal" className={`${field} mt-1.5`} />
            <span className="block text-right text-xs text-white/50">{badgeText.length}/{BADGE_TEXT_LIMIT}</span>
          </label>
          <Group label="Pick an emoji">
            <div className="grid w-full grid-cols-7 justify-items-center gap-1.5">
            {BADGE_EMOJIS.map((item) => (
              <button key={item} type="button" aria-pressed={emoji === item} onClick={() => setBadge(item, badgeText)} className="aspect-square w-full max-w-11 rounded-full border border-white/20 bg-white/[.06] text-xl aria-pressed:border-pink-200 aria-pressed:bg-pink-400/40">
                {item}
              </button>
            ))}
            </div>
          </Group>
        </>
      )}

      {step === 3 && <MemberPicker label="Your heart can be shared by two or more, don't be shy ;)" selected={profile.biases} onToggle={(m) => toggle("biases", m)} />}

      {step === 4 && <MemberPicker label="There's always one who makes you question your loyalty. Who's yours?" selected={profile.bias_wreckers} onToggle={(m) => toggle("bias_wreckers", m)} />}

      {step === 5 && <AlbumSwiper albums={albums} selected={profile.favorite_albums} onChange={(albums) => set("favorite_albums", albums)} />}

      {step === 6 && (
          <Group label="Which era had you hooked?">
            {ERAS.map((era) => (
              <Chip key={era} active={profile.favorite_era === era} onClick={() => set("favorite_era", profile.favorite_era === era ? "" : era)}>{era}</Chip>
            ))}
          </Group>
      )}

      {step === 7 && <SongPicker selected={profile.favorite_songs} onChange={(songs) => set("favorite_songs", songs)} />}

      {step === 8 && (
        <Group label="What are you here for?">
          {INTERESTS.map((interest) => (
            <Chip key={interest} active={profile.interests.includes(interest)} onClick={() => toggle("interests", interest)}>{interest}</Chip>
          ))}
        </Group>
      )}

      </div>

      <p role="alert" className="text-center text-sm text-pink-200 empty:hidden">{error}</p>
    </form>
  );
}

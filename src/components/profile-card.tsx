import type { Profile } from "@/lib/profile";
import Avatar from "./avatar";

/** `compact` shows only the name and badge, for screens with little height. */
export default function ProfileCard({ profile, compact = false }: { profile: Profile; compact?: boolean }) {
  const chips = [...profile.biases.map((m) => `♡ ${m}`), ...profile.interests];
  const details = [
    [profile.bias_wreckers.length > 1 ? "Bias wreckers" : "Bias wrecker", profile.bias_wreckers.join(", ")],
    [profile.favorite_albums.length > 1 ? "Albums" : "Album", profile.favorite_albums.join(", ")],
    ["Era", profile.favorite_era],
    ["Songs", profile.favorite_songs.filter(Boolean).join(", ")],
  ].filter(([, value]) => value);

  return (
    <div className="rounded-3xl border bg-white/[.07] p-3 sm:p-4" style={{ borderColor: profile.color }}>
      <div className="flex items-center gap-3">
        <Avatar avatar={profile.avatar} accessory={profile.accessory} color={profile.color} className={compact ? "size-14" : "size-14 sm:size-20"} />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{profile.display_name || "Your name"}</p>
          <p className="truncate text-sm" style={{ color: profile.color }}>@{profile.username || "username"}</p>
          {profile.badge && <p className="text-sm text-white/80">{profile.badge}</p>}
        </div>
      </div>
      {!compact && chips.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 text-[0.8rem]">
          {chips.map((chip) => (
            <li key={chip} className="rounded-full bg-white/10 px-2.5 py-1">{chip}</li>
          ))}
        </ul>
      )}
      {!compact && details.length > 0 && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.8rem] text-white/80">
          {details.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-white/50">{term}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

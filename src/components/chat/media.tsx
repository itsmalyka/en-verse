"use client";

import { useEffect, useState } from "react";
import type { Message } from "@/lib/chat";
import { createClient } from "@/lib/supabase/client";
import { saveSticker } from "./stickers";

/** The photo, video, voice note or sticker in a message. */
export default function MessageMedia({ message, userId, onLoad }: { message: Message; userId: string; onLoad: () => void }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState("");
  const path = message.media_path!;

  // Chat files are private, so each one needs a temporary link.
  useEffect(() => {
    let stale = false;
    createClient().storage.from("chat-media").createSignedUrl(path, 60 * 60 * 12).then(({ data }) => {
      if (stale) return;
      if (data) setUrl(data.signedUrl);
      else setFailed(true);
    });
    return () => { stale = true; };
  }, [path]);

  async function keep(favourite: boolean) {
    const { data } = await createClient().storage.from("chat-media").download(path);
    const ok = data && (await saveSticker(userId, data, favourite));
    setSaved(ok ? (favourite ? "favourite" : "saved") : "failed");
  }

  if (failed) return <p className="text-xs text-white/60">Couldn&apos;t load this attachment.</p>;
  if (!url) return <p className="text-xs text-white/60">Loading…</p>;
  if (message.kind === "audio") return <audio controls preload="metadata" src={url} aria-label="Voice note" className="h-10 w-60 max-w-full" />;
  if (message.kind === "video") return <video controls playsInline preload="metadata" src={url} onLoadedMetadata={onLoad} className="max-h-72 max-w-[80%] rounded-2xl" />;

  // Plain img: these are private, temporary links.
  if (message.kind === "sticker") {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Sticker" onLoad={onLoad} className="size-32 object-contain" />
        <div className="flex gap-1">
          {message.sender_id !== userId && (
            <button type="button" onClick={() => keep(false)} disabled={saved === "saved" || saved === "favourite"} className="px-2 text-[0.65rem] text-white/70 underline disabled:no-underline">{saved === "saved" || saved === "favourite" ? "Saved ✓" : "Save sticker"}</button>
          )}
          <button type="button" onClick={() => keep(true)} disabled={saved === "favourite"} className="px-2 text-[0.65rem] text-white/70 underline disabled:no-underline">{saved === "favourite" ? "★ Favourited" : "☆ Add to favourites"}</button>
        </div>
        {saved === "failed" && <p role="alert" className="px-2 text-[0.65rem] text-pink-200">Couldn&apos;t save</p>}
      </>
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className="max-w-[80%]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="Photo" onLoad={onLoad} className="max-h-72 rounded-2xl object-cover" />
    </a>
  );
}

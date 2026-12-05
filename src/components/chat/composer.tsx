"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { Message, MessageKind } from "@/lib/chat";
import { shrink } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import Stickers from "./stickers";

const EMOJIS = "😀 😂 🤣 😊 😍 🥰 😘 😎 🤩 🥳 😅 😭 🥹 😢 😡 😱 🤔 🙄 😴 🫠 🤭 🫢 😳 🥺 👍 👎 👏 🙌 🫶 🙏 💪 👀 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💕 ✨ 🔥 🎉 💯 🌙 ⭐ 🌸 🍒 🦇 🩸 🎤 🎧 🎶 📸 👑 🐱 🐶 🐰".split(" ");
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_SECONDS = 300;
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg",
};
const icon = "flex size-9 shrink-0 items-center justify-center rounded-full text-lg hover:bg-white/10 disabled:opacity-50";

export default function Composer({ chatId, userId, onSent }: { chatId: string; userId: string; onSent: (message: Message) => void }) {
  const [text, setText] = useState("");
  const [panel, setPanel] = useState<"emoji" | "stickers">();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState<number>();
  const recorder = useRef<MediaRecorder>(null);
  // Set when a recording should be thrown away instead of sent.
  const discard = useRef(false);

  async function insert(fields: { body?: string; kind?: MessageKind; media_path?: string }) {
    const { data, error } = await createClient().from("messages").insert({ chat_id: chatId, ...fields }).select().single();
    if (!error) onSent(data as Message);
    return !error;
  }

  async function sendFile(kind: MessageKind, blob: Blob) {
    // Drops codec details, which the storage type check doesn't accept.
    const type = blob.type.split(";")[0];
    if (!EXTENSIONS[type]) return setError("That file type isn't supported.");
    if (blob.size > MAX_BYTES) return setError("That file is over 25 MB.");
    setBusy(true);
    setError("");
    const bucket = createClient().storage.from("chat-media");
    const path = `${chatId}/${userId}/${crypto.randomUUID()}.${EXTENSIONS[type]}`;
    let ok = !(await bucket.upload(path, blob, { contentType: type })).error;
    if (ok) {
      ok = await insert({ kind, media_path: path });
      if (!ok) await bucket.remove([path]);
    }
    setBusy(false);
    if (!ok) setError("Not sent. Try again.");
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError("");
    const ok = await insert({ body });
    setBusy(false);
    if (!ok) return setError("Message not sent. Try again.");
    setText("");
    setPanel(undefined);
  }

  async function attach(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type.startsWith("video/")) return sendFile("video", file);
    // GIFs go as they are, so they keep moving.
    if (file.type === "image/gif") return sendFile("image", file);
    try {
      await sendFile("image", await shrink(file));
    } catch {
      setError("Couldn't read that picture. Try a JPG or PNG.");
    }
  }

  async function record() {
    setError("");
    setPanel(undefined);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setError("Allow microphone access to record voice notes.");
    }
    const media = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    discard.current = false;
    media.ondataavailable = (e) => chunks.push(e.data);
    media.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setSeconds(undefined);
      if (!discard.current) sendFile("audio", new Blob(chunks, { type: media.mimeType.split(";")[0] }));
    };
    media.start();
    recorder.current = media;
    setSeconds(0);
  }

  function stop(keep: boolean) {
    discard.current = !keep;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  const recording = seconds !== undefined;
  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_SECONDS) stop(true);
    }, 500);
    return () => clearInterval(timer);
  }, [recording]);

  // Leaving the chat throws away an unfinished recording and frees the microphone.
  useEffect(() => () => stop(false), []);

  const toggle = (name: "emoji" | "stickers") => setPanel((current) => (current === name ? undefined : name));

  return (
    <div className="border-t border-white/10 bg-[#14082e]/70 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
      {error && <p role="alert" className="pb-1 text-center text-sm text-pink-200">{error}</p>}
      {panel && (
        <div className="mb-2 max-h-52 overflow-y-auto rounded-xl bg-white/[.06]">
          {panel === "emoji" ? (
            <div className="flex flex-wrap p-1">
              {EMOJIS.map((emoji) => (
                <button key={emoji} type="button" aria-label={`Add ${emoji}`} onClick={() => setText((t) => (t.length + emoji.length <= 2000 ? t + emoji : t))} className="size-9 rounded-lg text-xl hover:bg-white/15">{emoji}</button>
              ))}
            </div>
          ) : (
            <Stickers userId={userId} onSend={(blob) => { setPanel(undefined); sendFile("sticker", blob); }} />
          )}
        </div>
      )}
      {recording ? (
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => stop(false)} className="h-9 px-3 text-sm text-white/70">Cancel</button>
          <p role="status" className="flex-1 text-center text-sm">🔴 Recording {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>
          <button type="button" onClick={() => stop(true)} aria-label="Send voice note" className="size-9 shrink-0 rounded-full bg-gradient-to-br from-pink-500 to-violet-500">➤</button>
        </div>
      ) : (
        <form onSubmit={send} className="flex items-center gap-1">
          <button type="button" aria-label="Emojis" aria-pressed={panel === "emoji"} onClick={() => toggle("emoji")} className={icon}>😊</button>
          <button type="button" aria-label="Stickers" aria-pressed={panel === "stickers"} onClick={() => toggle("stickers")} className={icon}>🏷️</button>
          <label className={`${icon} cursor-pointer focus-within:bg-white/10`}>
            <span aria-hidden>📎</span>
            <input type="file" accept="image/*,video/mp4,video/webm,video/quicktime" onChange={attach} disabled={busy} aria-label="Send a photo or video" className="sr-only" />
          </label>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label="Message" placeholder={busy ? "Sending…" : "Message"} autoComplete="off" enterKeyHint="send" className="h-9 min-w-0 flex-1 rounded-full border border-white/20 bg-white/[.06] px-3 text-base placeholder:text-sm placeholder:text-white/40 focus:border-pink-200 focus:outline-none" />
          {text.trim() ? (
            <button type="submit" disabled={busy} aria-label="Send" className="size-9 shrink-0 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 disabled:opacity-50">➤</button>
          ) : (
            <button type="button" onClick={record} disabled={busy} aria-label="Record voice note" className={icon}>🎙️</button>
          )}
        </form>
      )}
    </div>
  );
}

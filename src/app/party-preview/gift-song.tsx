import { useEffect, useRef, useState } from "react";

// Plays a gift's own song while it is open. Every other sound on the page,
// the party music included, is paused meanwhile, even if something tries to
// start it again, and whatever was playing picks up when the gift closes.
export function useSong(src: string) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const others = new Set([...document.querySelectorAll("audio")].filter((a) => a !== player && !a.paused));
    others.forEach((a) => a.pause());
    // Media events don't bubble, so listen while they travel down.
    function onAnyPlay(e: Event) {
      const other = e.target;
      if (other instanceof HTMLAudioElement && other !== player) {
        other.pause();
        others.add(other);
      }
    }
    document.addEventListener("play", onAnyPlay, true);
    // Lets the party's own sound button step aside while the gift has its own.
    document.body.dataset.giftSong = "on";
    // The gift was opened with a tap, so this is allowed; if not, the button below starts it.
    player.play().catch(() => {});

    let resume = false;
    function onVisibility() {
      if (!player) return;
      if (document.hidden) {
        resume = !player.paused;
        player.pause();
      } else if (resume) {
        player.play().catch(() => {});
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("play", onAnyPlay, true);
      delete document.body.dataset.giftSong;
      player.pause();
      others.forEach((a) => {
        if (a.isConnected) a.play().catch(() => {});
      });
    };
  }, []);

  return { audio, playing, setPlaying, src };
}

// The audio element and a small mute button for a gift's own song.
export function GiftSong({ song, className }: { song: ReturnType<typeof useSong>; className: string }) {
  const { audio, playing, setPlaying, src } = song;
  return (
    <>
      <audio ref={audio} src={src} preload="auto" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className={className} onClick={() => (playing ? audio.current?.pause() : audio.current?.play())}>
        {playing ? "🔊" : "🔇"}
      </button>
    </>
  );
}

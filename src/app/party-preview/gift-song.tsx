import { useEffect, useRef, useState } from "react";

// Plays "One and Only" while the gift is open. The party music is paused
// meanwhile, and picks up again when the gift closes.
export function useSong(src: string) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const others = [...document.querySelectorAll("audio")].filter((a) => a !== player && !a.paused);
    others.forEach((a) => a.pause());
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
      player.pause();
      others.forEach((a) => a.play().catch(() => {}));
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

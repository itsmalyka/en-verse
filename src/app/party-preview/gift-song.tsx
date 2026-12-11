import { useEffect, useRef, useState } from "react";

// One audio object per song, made once and reused, so opening a gift again
// never starts a second copy of the track on top of the first.
const songs = new Map<string, HTMLAudioElement>();

function songFor(src: string) {
  let audio = songs.get(src);
  if (!audio) {
    audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0.6;
    audio.preload = "auto";
    songs.set(src, audio);
  }
  return audio;
}

// Plays a gift's own song while it is open. Every other sound on the page,
// the party music included, is paused meanwhile, even if something tries to
// start it again, and whatever was playing picks up when the gift closes.
export function useSong(src: string) {
  const [audible, setAudible] = useState(false);
  const open = useRef(false);

  useEffect(() => {
    open.current = true;
    const player = songFor(src);
    // Only this gift's song may play: stop any other gift song that is left over.
    songs.forEach((other) => {
      if (other !== player) other.pause();
    });

    const others = new Set([...document.querySelectorAll("audio")].filter((a) => !a.paused));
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

    function sync() {
      setAudible(!player.paused && !player.muted);
    }
    const events = ["play", "pause", "volumechange"] as const;
    events.forEach((type) => player.addEventListener(type, sync));

    // The gift was opened with a tap, so this is allowed; if not, the button starts it.
    player.muted = false;
    player.play().catch(() => {});

    let resume = false;
    function onVisibility() {
      if (document.hidden) {
        resume = !player.paused;
        player.pause();
      } else if (resume) {
        player.play().catch(() => {});
      }
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      open.current = false;
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("play", onAnyPlay, true);
      delete document.body.dataset.giftSong;
      events.forEach((type) => player.removeEventListener(type, sync));
      player.pause();
      player.currentTime = 0;
      others.forEach((a) => {
        if (a.isConnected) a.play().catch(() => {});
      });
    };
  }, [src]);

  // Mutes and unmutes the one track. If it never got to start, the tap starts it.
  function toggle() {
    const player = songFor(src);
    if (player.paused) {
      player.muted = false;
      player.play().catch(() => {});
    } else {
      player.muted = !player.muted;
    }
  }

  // For a game with sound of its own: hold the song, then carry on from the same spot.
  function pause() {
    songFor(src).pause();
  }
  function resume() {
    // The game can finish up after the gift has closed; the song must stay off then.
    if (open.current) songFor(src).play().catch(() => {});
  }

  return { audible, toggle, pause, resume };
}

// A small mute button for a gift's own song.
export function GiftSong({ song, className }: { song: ReturnType<typeof useSong>; className: string }) {
  return (
    <button type="button" className={className} onClick={song.toggle} aria-label={song.audible ? "Mute the music" : "Play the music"}>
      {song.audible ? "🔊" : "🔇"}
    </button>
  );
}

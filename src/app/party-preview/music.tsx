import { useEffect, useRef, useState } from "react";

const SONG = "/assets/audios/drunkdazedreal.mp3";

// Starts when `on` turns true. The button mutes it, and is also the way in
// when the browser refuses to play sound before the page has been tapped.
export default function Music({ on }: { on: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    // A refusal is expected, and leaves the button saying "Tap for sound".
    if (on) audio.current?.play().catch(() => {});
  }, [on]);

  // Quiet while the tab is out of sight, and for good once the page is left.
  // Next can keep a left page alive but hidden, so the cleanup has to pause.
  useEffect(() => {
    const player = audio.current;
    if (player) player.volume = 0.6;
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
      player?.pause();
    };
  }, []);

  return (
    <>
      <audio ref={audio} className="party-song" src={SONG} preload="auto" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {on && (
        <button
          type="button"
          className="party-sound"
          onClick={() => (playing ? audio.current?.pause() : audio.current?.play())}
        >
          {playing ? "🔊 Mute" : "🔇 Tap for sound"}
        </button>
      )}
    </>
  );
}

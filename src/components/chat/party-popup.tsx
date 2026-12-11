"use client";

import { useEffect, useRef } from "react";

/** The room whose next message starts the party. Capitals don't matter. */
export const PARTY_ROOM = "Midnight Castle";

// The party preview, full screen over the chat. It is framed rather than
// imported, so its styles and sounds stay apart and all stop when it closes.
export default function PartyPopup({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const popup = dialog.current;
    const page = frame.current;
    popup?.showModal();
    // `replace` keeps the browser's back button out of the frame.
    page?.contentWindow?.location.replace("/party-preview");
    // Next can keep a left page alive but hidden, where the music would play on.
    return () => {
      page?.contentWindow?.location.replace("about:blank");
      popup?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label="Birthday party"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-black p-0 text-white open:flex"
    >
      <button type="button" onClick={onClose} className="shrink-0 px-3 pb-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] text-left text-xs text-white/70">
        ✕ Back to chat
      </button>
      <iframe ref={frame} title="Birthday party" allow="autoplay; fullscreen" className="min-h-0 w-full flex-1 border-0" />
    </dialog>
  );
}

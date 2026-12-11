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
    page?.contentWindow?.location.replace("/party-preview/chat");
    // Next can keep a left page alive but hidden, where the music would play on.
    return () => {
      page?.contentWindow?.location.replace("about:blank");
      popup?.close();
    };
  }, []);

  // The party has its own button for leaving, which asks this page to close it.
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin === window.location.origin && event.data?.type === "party-close") onClose();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onClose]);

  return (
    <dialog
      ref={dialog}
      aria-label="Birthday party"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      {/* Clear until the party's own darkness falls, so the chat blinks out. */}
      <iframe ref={frame} title="Birthday party" allow="autoplay; fullscreen" className="size-full border-0 bg-transparent" />
    </dialog>
  );
}

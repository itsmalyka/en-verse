import type { Metadata } from "next";
import Party from "../party";

export const metadata: Metadata = { title: "Party", robots: { index: false } };

// The party as it plays over the Midnight Castle chat: the screen blinks out of
// the chat straight into the castle, with no lounge picture in between.
export default function PartyOverChatPage() {
  return <Party overChat />;
}

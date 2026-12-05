export type Person = {
  id: string;
  username: string;
  display_name: string;
  avatar: string;
  accessory: string;
  color: string;
};

export type Chat = {
  id: string;
  kind: "direct" | "room";
  name: string | null;
  last_message_at: string;
  chat_members: { user_id: string; profiles: Person }[];
};

export type MessageKind = "text" | "image" | "video" | "audio" | "sticker";
export type Message = { id: number; chat_id: string; sender_id: string; body: string; created_at: string; kind: MessageKind; media_path: string | null };

/** What to show for a message where only a line of text fits. */
export const preview = (message: Message) =>
  ({ image: "📷 Photo", video: "🎬 Video", audio: "🎙️ Voice note", sticker: "🏷️ Sticker", text: message.body })[message.kind] ?? message.body;

export const PERSON_COLUMNS = "id, username, display_name, avatar, accessory, color";
export const CHAT_COLUMNS = `id, kind, name, last_message_at, chat_members(user_id, profiles(${PERSON_COLUMNS}))`;

/** The other person in a direct chat. */
export const partner = (chat: Chat, me: string) => chat.chat_members.find((m) => m.user_id !== me)?.profiles;

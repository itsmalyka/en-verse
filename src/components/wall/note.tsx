import { THEMES, type NoteStyle } from "@/lib/wall";
import { FONTS } from "./fonts";

/** A pinned sticky note. `children` goes along the bottom. */
export default function Note({ note, image, children }: { note: NoteStyle; image?: string; children?: React.ReactNode }) {
  const border = THEMES.find((theme) => theme.paper === note.paper)?.border;

  return (
    <article className="relative rounded-sm p-2.5 pt-4 shadow-[0_6px_14px_rgba(0,0,0,0.25)]" style={{ background: note.paper, color: note.ink, border: border && `4px solid ${border}` }}>
      {/* The pin. */}
      <span aria-hidden className="absolute -top-1.5 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fda4af,#e11d48_55%,#881337)] shadow-[0_3px_3px_rgba(0,0,0,0.35)]" />
      {image && (
        // A plain img: uploads are already resized, and previews are blob URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="Picture on this note" loading="lazy" className="mb-1.5 max-h-64 w-full rounded-sm object-cover" />
      )}
      {note.body && <p className={`whitespace-pre-wrap break-words ${FONTS[note.font]?.className ?? ""}`}>{note.body}</p>}
      {children}
    </article>
  );
}

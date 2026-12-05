import { Caveat, Permanent_Marker, Playfair_Display, Special_Elite } from "next/font/google";

const hand = Caveat({ subsets: ["latin"] });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400" });
const serif = Playfair_Display({ subsets: ["latin"] });
const type = Special_Elite({ subsets: ["latin"], weight: "400" });

export const FONTS: Record<string, { label: string; className: string }> = {
  hand: { label: "Handwritten", className: `${hand.className} text-lg leading-tight` },
  marker: { label: "Marker", className: `${marker.className} text-sm` },
  clean: { label: "Clean", className: "font-sans text-sm" },
  serif: { label: "Elegant", className: `${serif.className} text-sm` },
  type: { label: "Typewriter", className: `${type.className} text-sm` },
};

import { getImageProps } from "next/image";

// The lounge art: a tall one for phones, a wide one for desktop.
export default function LoungeBackground() {
  const common = { alt: "", fill: true, sizes: "100vw" };
  const desktop = getImageProps({ ...common, src: "/assets/backgrounds/lounge_desktop.png" }).props;
  const phone = getImageProps({ ...common, src: "/assets/backgrounds/lounge_phone.jpeg", loading: "eager" }).props;

  return (
    // Fixed so it also sits behind the tabs, covering the app's default background.
    <div aria-hidden className="fixed inset-0 -z-10">
      <picture>
        <source media="(min-width: 768px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
        <img {...phone} alt="" className="object-cover" />
      </picture>
      <div className="absolute inset-0 bg-[#14082e]/35" />
    </div>
  );
}

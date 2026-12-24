/** Points at the resized copies that scripts/export.mjs writes next to each image. */
export default function loader({ src, width }: { src: string; width: number }) {
  return src.replace(/\.jpg$/, `.${width}.webp`);
}

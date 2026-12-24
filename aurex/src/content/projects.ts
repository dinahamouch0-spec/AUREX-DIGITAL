import type { StaticImageData } from "next/image";
import carDetail from "@/assets/corvane-detail.jpg";
import carDesk from "@/assets/corvane-desktop.jpg";
import carFront from "@/assets/corvane-front.jpg";
import carPhone from "@/assets/corvane-phone.jpg";
import carSide from "@/assets/corvane-side.jpg";
import lowDesk from "@/assets/lowfire-desktop.jpg";
import lowPhone from "@/assets/lowfire-phone.jpg";
import lowPlate from "@/assets/lowfire-plate.jpg";
import lowTall from "@/assets/lowfire-tall.jpg";
import lowWide from "@/assets/lowfire-wide.jpg";
import serBag from "@/assets/serac-bag.jpg";
import serDesk from "@/assets/serac-desktop.jpg";
import serDetail from "@/assets/serac-detail.jpg";
import serPhone from "@/assets/serac-phone.jpg";
import serWide from "@/assets/serac-wide.jpg";

type Img = { src: StaticImageData; alt: string };

export type Project = {
  slug: "serac" | "corvane" | "lowfire";
  name: string;
  kind: string;
  line: string;
  scene: Img;
  desktop: StaticImageData;
  phone: StaticImageData;
  question: string;
  answer: string;
  decisions: { title: string; body: string }[];
  images: [Img, Img];
  palette: { name: string; hex: string }[];
  type: { name: string; note: string };
};

/* All three are fictional. They exist to show how we approach a category. */
export const projects: Project[] = [
  {
    slug: "serac",
    name: "Sérac",
    kind: "Luxury fashion e-commerce",
    line: "A store that behaves like a gallery. One garment at a time, in cold northern light.",
    scene: { src: serWide, alt: "An ivory pleated gown standing on a pale plinth beside a black structured handbag, lit by a single hard light." },
    desktop: serDesk,
    phone: serPhone,
    question: "How do you sell online without looking like a shop?",
    answer: "Most fashion stores open with a grid. Sérac opens with a single object and the space around it. The price, the size and the bag are always one step away, but they never arrive before the garment does.",
    decisions: [
      { title: "One object per screen", body: "Each piece is given a full view of its own, the way a gallery hangs one work on a wall. Scrolling becomes walking." },
      { title: "Buying stays in reach", body: "Size, price and the add button sit together beside the image. No quick-view layers, no pop-ups, no countdowns." },
      { title: "Colour from the material", body: "The palette is glacier grey and black, so the only warmth on the page is the cloth itself." },
    ],
    images: [
      { src: serDetail, alt: "Close view of narrow ivory pleats falling from the waist of the gown." },
      { src: serBag, alt: "A black leather handbag with a single arched handle on a pale stone block." },
    ],
    palette: [{ name: "Glacier", hex: "#D5DADB" }, { name: "Meltwater", hex: "#9FADB1" }, { name: "Silk", hex: "#F2EFE8" }, { name: "Night", hex: "#0E1112" }],
    type: { name: "Bodoni Moda", note: "High contrast and very large, set like the masthead of a fashion title." },
  },
  {
    slug: "corvane",
    name: "Corvane",
    kind: "Premium automotive showroom",
    line: "A showroom after hours. The lights come up on one car, and you walk around it.",
    scene: { src: carSide, alt: "Side profile of a black fastback car, its outline drawn by thin lines of reflected light." },
    desktop: carDesk,
    phone: carPhone,
    question: "How much of a car do you need to show?",
    answer: "Very little, if the light is right. Corvane never shows the whole car in daylight. Reflections describe the shape, and the page lets visitors walk around it from nose to tail before it says a word about numbers.",
    decisions: [
      { title: "Light does the drawing", body: "An original car, modelled for this concept and lit only by ceiling lines, so the bodywork is described by reflection." },
      { title: "Walk around first", body: "The first interaction is a change of viewpoint: front, profile, rear. Specifications come after curiosity." },
      { title: "One request", body: "The whole page leads to a single action, a private viewing. Nothing competes with it." },
    ],
    images: [
      { src: carDetail, alt: "The rear corner of the car with a single thin red light running across the tail." },
      { src: carFront, alt: "Front three-quarter view of the black car on a dark polished floor." },
    ],
    palette: [{ name: "Showroom", hex: "#050607" }, { name: "Graphite", hex: "#23272B" }, { name: "Tube light", hex: "#E6EEF2" }, { name: "Tail", hex: "#FF2A1F" }],
    type: { name: "Saira", note: "Wide, square and light, close to the lettering on an instrument panel." },
  },
  {
    slug: "lowfire",
    name: "Lowfire",
    kind: "Modern restaurant",
    line: "A restaurant that cooks slowly, with a website that tells you what is for dinner.",
    scene: { src: lowTall, alt: "A table seen from above in evening sun: scallops on a white plate, two glasses of amber wine and a bowl of small oranges on a red-orange cloth." },
    desktop: lowDesk,
    phone: lowPhone,
    question: "What does a hungry person need from a website?",
    answer: "What is on tonight, what it costs, and whether there is a table. Lowfire answers all three on one page, in the colour of the tablecloth, with nothing to download and nothing to pinch.",
    decisions: [
      { title: "The menu is the homepage", body: "Dishes are set as large type, directly on the page. Never a PDF." },
      { title: "One colour, committed", body: "The whole site is the table. The background is sampled from the cloth in the photograph, so image and page become one surface." },
      { title: "Reserve with a thumb", body: "Guests, day and time are three taps, sized for one hand on a pavement outside." },
    ],
    images: [
      { src: lowPlate, alt: "Three seared scallops in a bright orange sauce with small green leaves, seen from above." },
      { src: lowWide, alt: "The table from a low angle, long shadows falling across the red-orange cloth." },
    ],
    palette: [{ name: "Cloth", hex: "#C93A12" }, { name: "Ember", hex: "#7A1C06" }, { name: "Porcelain", hex: "#F6E9DC" }, { name: "Bay leaf", hex: "#2F3A1C" }],
    type: { name: "Bricolage Grotesque", note: "Heavy and slightly irregular, like letters cut by hand for a kitchen wall." },
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

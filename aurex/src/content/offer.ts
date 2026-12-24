export const services = [
  {
    id: "web",
    no: "01",
    title: "Web Design & Development",
    summary:
      "A site designed and built as one piece of work, so what you approve is what your visitors get.",
    includes: ["Art direction and interface design", "Responsive front-end build", "Search and social metadata", "Handover you can work with"],
  },
  {
    id: "commerce",
    no: "02",
    title: "E-commerce Experiences",
    summary:
      "Product pages with the presence of a shop window, and a path to checkout with nothing in the way.",
    includes: ["Storefront and product page design", "Cart and checkout flow", "Catalogue structure", "Payment provider integration"],
  },
  {
    id: "landing",
    no: "03",
    title: "Landing Pages",
    summary:
      "One page, one audience, one action. Built for a launch, a campaign or an offer that has to be understood fast.",
    includes: ["Message and page structure", "Single-page design and build", "Inquiry or sign-up form", "Fast loading on mobile"],
  },
  {
    id: "maintenance",
    no: "04",
    title: "Website Maintenance",
    summary:
      "Steady care after launch. Content stays current, software stays patched, small problems stay small.",
    includes: ["Content and image updates", "Software and dependency updates", "Routine health checks", "Small improvements over time"],
  },
] as const;

export type ServiceId = (typeof services)[number]["id"];

export const pricing = {
  builds: [
    { type: "landing", name: "Landing pages", price: 150, note: "A single, focused page for a launch, a campaign or an offer." },
    { type: "business", name: "Business websites", price: 250, note: "A complete site that explains what you do and earns the inquiry." },
    { type: "ecommerce", name: "E-commerce", price: 400, note: "A storefront with product pages, a cart and a clear way to pay." },
  ],
  care: { type: "maintenance", name: "Monthly maintenance", price: 20, note: "The ground everything stands on. Updates, checks and small changes, every month." },
} as const;

export const stages = [
  { title: "Discover.", body: "We start with the business, not the homepage. Who it is for, what it has to change, and what is standing in the way." },
  { title: "Design.", body: "Structure first, then surface. Layout, type, image and motion are drawn as one system until nothing is left to remove." },
  { title: "Deliver.", body: "The design is built in code, tested on real screen sizes and made fast. Then it goes live, and it is yours." },
] as const;

export const principles = [
  { term: "Craftsmanship", text: "Every line, margin and transition is there because someone decided it should be." },
  { term: "Performance", text: "Speed is part of the design. A beautiful page that arrives late has already lost." },
  { term: "Clarity", text: "People should know where they are, what you offer and what to do next." },
  { term: "Growth", text: "A website earns its place by bringing you closer to the customers you want." },
] as const;

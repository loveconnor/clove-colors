import { createPaletteRecipe } from "./color/engine";
import { curatedPaletteSchema } from "./color/schemas";
import type { Palette } from "./color/types";

type CuratedInput = Omit<NonNullable<Palette["properties"]>, never> & {
  slug: string;
  name: string;
  colors: string[];
  tags: string[];
  usageNote: string;
};

const inputs: CuratedInput[] = [
  { slug: "signal-garden", name: "Signal Garden", colors: ["#102A43", "#1F7A5B", "#7BC47F", "#F5C451", "#F7F3E8"], tags: ["clear", "organic", "confident"], usageNote: "Deep navigation, calm product surfaces, and a warm highlight for moments that need attention.", family: "green", temperature: "mixed", chroma: "vivid", luminance: "balanced", context: "product" },
  { slug: "oxide-ledger", name: "Oxide Ledger", colors: ["#231F20", "#6B3F2C", "#B55D3E", "#D9A066", "#F2E9DD"], tags: ["tactile", "grounded", "editorial"], usageNote: "A material, print-minded palette for portfolios, publishing, and product storytelling.", family: "orange", temperature: "warm", chroma: "muted", luminance: "balanced", context: "editorial" },
  { slug: "night-transit", name: "Night Transit", colors: ["#0B1020", "#26315D", "#4D6CE8", "#67D5E8", "#E9F2FF"], tags: ["technical", "night", "electric"], usageNote: "Built for dark dashboards where cool accents must stay distinct against dense information.", family: "blue", temperature: "cool", chroma: "vivid", luminance: "dark", context: "data" },
  { slug: "paper-orchid", name: "Paper Orchid", colors: ["#2F2333", "#72516E", "#B486AB", "#E1C5D8", "#FBF7F2"], tags: ["soft", "composed", "literary"], usageNote: "Quiet hierarchy for editorial interfaces, cultural projects, and considered brand systems.", family: "purple", temperature: "mixed", chroma: "muted", luminance: "light", context: "editorial" },
  { slug: "harbor-map", name: "Harbor Map", colors: ["#102E3A", "#176B73", "#59A9A4", "#E0B95B", "#F4F1E7"], tags: ["coastal", "measured", "trustworthy"], usageNote: "A restrained service palette with enough warmth to keep utility screens from feeling clinical.", family: "teal", temperature: "cool", chroma: "muted", luminance: "balanced", context: "product" },
  { slug: "apricot-index", name: "Apricot Index", colors: ["#3A2A24", "#9A4B36", "#E17B52", "#F3B77B", "#FFF4DF"], tags: ["warm", "human", "optimistic"], usageNote: "Friendly commerce and onboarding color with a dark anchor that protects readability.", family: "orange", temperature: "warm", chroma: "vivid", luminance: "light", context: "brand" },
  { slug: "civic-violet", name: "Civic Violet", colors: ["#171329", "#3E2C77", "#7656C9", "#B9A7EF", "#F4F0FF"], tags: ["public", "assured", "modern"], usageNote: "A clear violet scale suited to public-interest tools, research products, and accessible calls to action.", family: "purple", temperature: "cool", chroma: "vivid", luminance: "balanced", context: "product" },
  { slug: "field-notes", name: "Field Notes", colors: ["#273127", "#586B4C", "#93A66F", "#D3C79A", "#F5F0DF"], tags: ["natural", "quiet", "durable"], usageNote: "Low-chroma greens and paper neutrals for research, documentation, and sustainable brands.", family: "green", temperature: "warm", chroma: "muted", luminance: "light", context: "editorial" },
  { slug: "cobalt-punch", name: "Cobalt Punch", colors: ["#111827", "#1647C8", "#3B82F6", "#F43F6D", "#FFF3A3"], tags: ["bold", "digital", "fast"], usageNote: "High-energy campaign color supported by a dependable product blue and dark neutral.", family: "blue", temperature: "mixed", chroma: "vivid", luminance: "balanced", context: "brand" },
  { slug: "quiet-terminal", name: "Quiet Terminal", colors: ["#111513", "#29352F", "#4D6A5A", "#9BB4A5", "#E6ECE8"], tags: ["developer", "focused", "low-glare"], usageNote: "A low-glare green-neutral palette for technical workspaces and long reading sessions.", family: "green", temperature: "cool", chroma: "muted", luminance: "dark", context: "product" },
  { slug: "rose-circuit", name: "Rose Circuit", colors: ["#25131E", "#7A284E", "#C64373", "#EE8EAE", "#FFE7EF"], tags: ["expressive", "sharp", "contemporary"], usageNote: "A focused magenta system for creative tools that still need dark-mode depth and control.", family: "pink", temperature: "warm", chroma: "vivid", luminance: "balanced", context: "brand" },
  { slug: "mineral-water", name: "Mineral Water", colors: ["#16303D", "#28667A", "#68A6B3", "#BAD6D5", "#F2F8F5"], tags: ["clean", "calm", "spacious"], usageNote: "Cool, breathable surfaces for health-adjacent products without making clinical claims.", family: "cyan", temperature: "cool", chroma: "muted", luminance: "light", context: "product" },
  { slug: "amber-console", name: "Amber Console", colors: ["#18130D", "#513A19", "#A66A13", "#F0A928", "#FFE2A3"], tags: ["system", "focused", "industrial"], usageNote: "An amber-led dark palette for monitoring, operations, and information that needs measured salience.", family: "yellow", temperature: "warm", chroma: "vivid", luminance: "dark", context: "data" },
  { slug: "plum-archive", name: "Plum Archive", colors: ["#2E1F2A", "#604056", "#916F82", "#C8AEBB", "#F3E8EC"], tags: ["archival", "subtle", "cultured"], usageNote: "Subdued plum and rose neutrals for archives, collections, and slow editorial experiences.", family: "purple", temperature: "warm", chroma: "muted", luminance: "balanced", context: "editorial" },
  { slug: "alpine-marker", name: "Alpine Marker", colors: ["#17352F", "#1D7A64", "#63B68D", "#F1C84B", "#F7F4E8"], tags: ["active", "outdoor", "clear"], usageNote: "A practical outdoor brand palette with a high-visibility marker color and grounded greens.", family: "green", temperature: "mixed", chroma: "vivid", luminance: "light", context: "brand" },
  { slug: "infrared-paper", name: "Infrared Paper", colors: ["#291716", "#7D302B", "#D44B3F", "#F29A75", "#FFF0E5"], tags: ["urgent", "editorial", "warm"], usageNote: "A controlled red-orange family for reports, campaigns, and decisive information hierarchy.", family: "red", temperature: "warm", chroma: "vivid", luminance: "balanced", context: "editorial" },
  { slug: "lake-effect", name: "Lake Effect", colors: ["#13253A", "#31577C", "#6C91B3", "#B9CCD8", "#F4F6F5"], tags: ["steady", "cool", "professional"], usageNote: "A measured blue-gray palette for professional software where content should lead.", family: "blue", temperature: "cool", chroma: "muted", luminance: "light", context: "product" },
  { slug: "chartreuse-grid", name: "Chartreuse Grid", colors: ["#142218", "#365A38", "#6E993F", "#B9D45B", "#F1F6C8"], tags: ["analytical", "fresh", "distinct"], usageNote: "A green-yellow sequence for data accents and operational states, supported by dark natural neutrals.", family: "lime", temperature: "mixed", chroma: "vivid", luminance: "balanced", context: "data" },
  { slug: "clay-interface", name: "Clay Interface", colors: ["#332724", "#72554A", "#AB8372", "#D6B7A7", "#F5E9E0"], tags: ["warm", "quiet", "tactile"], usageNote: "Soft earth tones for tools that need warmth without decorative noise.", family: "brown", temperature: "warm", chroma: "muted", luminance: "light", context: "product" },
  { slug: "electric-iris", name: "Electric Iris", colors: ["#161128", "#40308A", "#7357E6", "#A98BFF", "#EFE9FF"], tags: ["creative", "electric", "precise"], usageNote: "A compact violet spectrum for creative software, prototypes, and high-contrast brand moments.", family: "violet", temperature: "cool", chroma: "vivid", luminance: "dark", context: "brand" },
  { slug: "fog-and-signal", name: "Fog & Signal", colors: ["#1F2933", "#64717C", "#B2BBC1", "#F36B4F", "#F7F7F3"], tags: ["neutral", "signal", "functional"], usageNote: "Neutral infrastructure with one clear signal color for utilities, forms, and status-heavy interfaces.", family: "gray", temperature: "mixed", chroma: "muted", luminance: "balanced", context: "product" },
  { slug: "sea-glass-data", name: "Sea Glass Data", colors: ["#12343B", "#287D7A", "#62B5A8", "#B4DDD1", "#F0F8F3"], tags: ["data", "clean", "ordered"], usageNote: "A sequential-feeling teal family for analytical surfaces; use redundant labels for categorical meaning.", family: "teal", temperature: "cool", chroma: "muted", luminance: "light", context: "data" },
  { slug: "saffron-studio", name: "Saffron Studio", colors: ["#2B2015", "#765023", "#C88725", "#F2C05B", "#FFF1C2"], tags: ["craft", "optimistic", "warm"], usageNote: "A studio-minded gold palette for makers, hospitality, and tactile brand experiences.", family: "yellow", temperature: "warm", chroma: "vivid", luminance: "light", context: "brand" },
  { slug: "polar-night", name: "Polar Night", colors: ["#0E1524", "#243756", "#486B91", "#8EB2C8", "#E3EEF2"], tags: ["night", "structured", "calm"], usageNote: "A cool dark system for dense interfaces that need depth without pure black surfaces.", family: "blue", temperature: "cool", chroma: "muted", luminance: "dark", context: "data" },
];

export const curatedPalettes: Palette[] = inputs.map((input, index) => curatedPaletteSchema.parse({
  slug: input.slug,
  name: input.name,
  tags: input.tags,
  usageNote: input.usageNote,
  properties: {
    family: input.family,
    temperature: input.temperature,
    chroma: input.chroma,
    luminance: input.luminance,
    context: input.context,
  },
  recipe: {
    ...createPaletteRecipe(input.colors.length, "free", 10_000 + index),
    colors: input.colors,
    locked: input.colors.map(() => true),
  },
  provenance: {
    author: "Clove Colors",
    createdAt: "2026-07-21",
    reviewedAt: "2026-07-21",
    method: "original-curation",
  },
}));

export function getPalette(slug: string) {
  return curatedPalettes.find((palette) => palette.slug === slug);
}

export function searchPalettes(filters: {
  query?: string;
  family?: string;
  temperature?: string;
  chroma?: string;
  luminance?: string;
  context?: string;
  limit?: number;
}) {
  const query = filters.query?.toLowerCase();
  return curatedPalettes
    .filter((palette) => {
      const searchable = [palette.name, palette.usageNote, ...(palette.tags ?? [])].join(" ").toLowerCase();
      return (!query || searchable.includes(query))
        && (!filters.family || palette.properties?.family === filters.family)
        && (!filters.temperature || palette.properties?.temperature === filters.temperature)
        && (!filters.chroma || palette.properties?.chroma === filters.chroma)
        && (!filters.luminance || palette.properties?.luminance === filters.luminance)
        && (!filters.context || palette.properties?.context === filters.context);
    })
    .slice(0, filters.limit ?? 24);
}

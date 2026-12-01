// Mock furniture catalog for the demo. Every listing, price and gallery here is
// made up for demonstration purposes. Images are placeholders from picsum.photos.

export const CATEGORIES = [
  "sideboard",
  "dining_table",
  "dining_chair",
  "lounge_chair",
  "sofa",
  "coffee_table",
  "lamp",
  "rug",
  "bed",
  "desk",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const PERIODS = [
  "Antique",
  "Art Deco",
  "Mid-century",
  "Late 20th century",
  "Contemporary",
] as const;
export type Period = (typeof PERIODS)[number];

export const STOCK_STATUSES = ["in_stock", "made_to_order", "sold"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export interface Piece {
  id: string;
  title: string;
  category: Category;
  maker: string;
  materials: string[];
  style: string;
  period: Period;
  circa?: string;
  dimensions_cm: { width: number; depth: number; height: number };
  price: { amount: number; currency: "USD" };
  /** What one unit of the price buys, for example "each" or "set of 6". */
  unit: string;
  location: string;
  stock_status: StockStatus;
  lead_time_weeks?: number;
  gallery: string;
  description: string;
  listed_at: string;
}

type Row = Omit<Piece, "price" | "dimensions_cm" | "unit"> & {
  usd: number;
  w: number;
  d: number;
  h: number;
  unit?: string;
};

const rows: Row[] = [
  // Sideboards
  {
    id: "sb-101", title: "Walnut sideboard with tambour doors", category: "sideboard",
    maker: "Linden & Pike", materials: ["walnut", "brass"], style: "Minimalist", period: "Contemporary",
    w: 160, d: 45, h: 76, usd: 3200, location: "New York, US", stock_status: "in_stock",
    gallery: "Halden & Rowe", listed_at: "2026-11-18",
    description: "Solid American walnut case with two tambour doors that slide into the sides, adjustable shelves and slim brass pulls. Oil finish.",
  },
  {
    id: "sb-102", title: "Walnut credenza with cane doors", category: "sideboard",
    maker: "Milo Baughman for Glenn of California", materials: ["walnut", "cane"], style: "American modern",
    period: "Mid-century", circa: "c. 1958", w: 175, d: 46, h: 74, usd: 3850, location: "Los Angeles, US",
    stock_status: "in_stock", gallery: "Casa Orla", listed_at: "2026-10-02",
    description: "Low credenza in walnut with woven cane door panels and three interior drawers. Professionally refinished, cane replaced in 2024.",
  },
  {
    id: "sb-103", title: "Live-edge walnut sideboard", category: "sideboard",
    maker: "Field Joinery", materials: ["walnut", "blackened steel"], style: "Organic modern", period: "Contemporary",
    w: 178, d: 48, h: 80, usd: 2900, location: "Austin, US", stock_status: "made_to_order", lead_time_weeks: 10,
    gallery: "Pecan Street Modern", listed_at: "2026-11-25",
    description: "Made to order from a single walnut slab with the live edge kept on the top. Blackened steel base. Width can be adjusted by up to 10 cm.",
  },
  {
    id: "sb-104", title: "Compact walnut media sideboard", category: "sideboard",
    maker: "Hollow Oak Studio", materials: ["walnut", "oak"], style: "Japandi", period: "Contemporary",
    w: 152, d: 42, h: 60, usd: 1850, location: "San Francisco, US", stock_status: "in_stock",
    gallery: "Fogline Gallery", listed_at: "2026-09-14",
    description: "Low walnut cabinet with oak interior, cable cut-outs at the back and push-to-open doors. Sized for a living room or a narrow dining wall.",
  },
  {
    id: "sb-105", title: "Edward Wormley walnut cabinet for Dunbar", category: "sideboard",
    maker: "Edward Wormley for Dunbar", materials: ["walnut", "brass"], style: "American modern",
    period: "Mid-century", circa: "c. 1955", w: 180, d: 50, h: 78, usd: 4200, location: "Chicago, US",
    stock_status: "in_stock", gallery: "Northfold Modern", listed_at: "2026-08-30",
    description: "Four-door walnut cabinet on a recessed plinth with original brass hardware and Dunbar label. Light wear consistent with age.",
  },
  {
    id: "sb-106", title: "Long walnut sideboard with fluted doors", category: "sideboard",
    maker: "Studio Teller", materials: ["walnut"], style: "Minimalist", period: "Contemporary",
    w: 200, d: 48, h: 78, usd: 3600, location: "New York, US", stock_status: "in_stock",
    gallery: "Halden & Rowe", listed_at: "2026-11-05",
    description: "Four fluted walnut doors over a flush plinth. Two drawers behind the center doors for flatware.",
  },
  {
    id: "sb-107", title: "Book-matched walnut sideboard", category: "sideboard",
    maker: "Ridge & Grain", materials: ["walnut"], style: "Organic modern", period: "Contemporary",
    w: 214, d: 51, h: 81, usd: 6800, location: "Austin, US", stock_status: "made_to_order", lead_time_weeks: 14,
    gallery: "Pecan Street Modern", listed_at: "2026-07-21",
    description: "Statement sideboard with book-matched claro walnut doors and hand-cut joinery. Each piece is signed and dated.",
  },
  {
    id: "sb-108", title: "Walnut and travertine sideboard", category: "sideboard",
    maker: "Atelier Brume", materials: ["walnut", "travertine"], style: "Organic modern", period: "Contemporary",
    w: 172, d: 45, h: 75, usd: 5400, location: "Paris, FR", stock_status: "in_stock",
    gallery: "Atelier Mireaux", listed_at: "2026-10-19",
    description: "Walnut case topped with a honed travertine slab. Rounded corners and a recessed base give it a floating look.",
  },
  {
    id: "sb-109", title: "Lane Acclaim walnut sideboard", category: "sideboard",
    maker: "Lane Furniture", materials: ["walnut", "oak"], style: "American modern", period: "Mid-century",
    circa: "c. 1962", w: 165, d: 46, h: 76, usd: 2400, location: "Chicago, US", stock_status: "sold",
    gallery: "Northfold Modern", listed_at: "2026-06-11",
    description: "Classic dovetail-inlay walnut sideboard with three drawers and two doors. Sold, listed for reference.",
  },
  {
    id: "sb-110", title: "Arne Vodder teak sideboard for Sibast", category: "sideboard",
    maker: "Arne Vodder for Sibast", materials: ["teak"], style: "Scandinavian", period: "Mid-century",
    circa: "c. 1958", w: 170, d: 45, h: 80, usd: 5900, location: "Copenhagen, DK", stock_status: "in_stock",
    gallery: "Kestrel Vintage", listed_at: "2026-09-02",
    description: "Teak sideboard with reversible sliding doors (teak on one side, painted panels on the other). Restored by a Danish cabinetmaker.",
  },
  {
    id: "sb-111", title: "White oak sideboard with ribbed doors", category: "sideboard",
    maker: "Oakhaven Workshop", materials: ["white oak"], style: "Scandinavian", period: "Contemporary",
    w: 180, d: 45, h: 75, usd: 2650, location: "Chicago, US", stock_status: "made_to_order", lead_time_weeks: 8,
    gallery: "Northfold Modern", listed_at: "2026-11-12",
    description: "Rift-sawn white oak with ribbed door fronts and a soap finish. Available in three stains.",
  },
  {
    id: "sb-112", title: "Danish teak sideboard", category: "sideboard",
    maker: "Unknown Danish maker", materials: ["teak"], style: "Scandinavian", period: "Mid-century",
    circa: "c. 1965", w: 170, d: 44, h: 78, usd: 2200, location: "Copenhagen, DK", stock_status: "in_stock",
    gallery: "Kestrel Vintage", listed_at: "2026-10-27",
    description: "Teak sideboard with four drawers and two doors, carved handles. Good vintage condition.",
  },
  {
    id: "sb-113", title: "Art Deco burl walnut buffet", category: "sideboard",
    maker: "Unknown French maker", materials: ["burl walnut", "brass"], style: "Art Deco", period: "Art Deco",
    circa: "c. 1930", w: 168, d: 50, h: 95, usd: 3950, location: "Paris, FR", stock_status: "in_stock",
    gallery: "Atelier Mireaux", listed_at: "2026-11-09",
    description: "French buffet in burl walnut veneer with stepped top and brass escutcheons. Restored shellac finish.",
  },

  // Dining tables
  {
    id: "dt-101", title: "Round walnut pedestal dining table", category: "dining_table",
    maker: "Linden & Pike", materials: ["walnut"], style: "Minimalist", period: "Contemporary",
    w: 120, d: 120, h: 75, usd: 3400, location: "New York, US", stock_status: "in_stock",
    gallery: "Halden & Rowe", listed_at: "2026-10-14",
    description: "Seats four. Solid walnut top on a turned pedestal base, hard-wax oil finish.",
  },
  {
    id: "dt-102", title: "Extendable teak dining table", category: "dining_table",
    maker: "Gudme Møbelfabrik", materials: ["teak"], style: "Scandinavian", period: "Mid-century",
    circa: "c. 1964", w: 160, d: 90, h: 73, usd: 2450, location: "Copenhagen, DK", stock_status: "in_stock",
    gallery: "Kestrel Vintage", listed_at: "2026-09-23",
    description: "Teak table with two hidden leaves, extends from 160 cm to 240 cm. Seats six to ten.",
  },
  {
    id: "dt-103", title: "Oval travertine dining table", category: "dining_table",
    maker: "Officina Marmi", materials: ["travertine"], style: "Italian modern", period: "Late 20th century",
    circa: "c. 1975", w: 220, d: 110, h: 74, usd: 7800, location: "Milan, IT", stock_status: "in_stock",
    gallery: "Studio Varenna", listed_at: "2026-08-08",
    description: "Oval Roman travertine top on two sculpted pedestals. Very heavy, ships in three crates.",
  },
  {
    id: "dt-104", title: "White oak trestle dining table", category: "dining_table",
    maker: "Oakhaven Workshop", materials: ["white oak"], style: "Scandinavian", period: "Contemporary",
    w: 240, d: 100, h: 75, usd: 4900, location: "Chicago, US", stock_status: "made_to_order", lead_time_weeks: 12,
    gallery: "Northfold Modern", listed_at: "2026-11-20",
    description: "Seats eight to ten. Rift-sawn white oak top on pegged trestles. Made to order in 200, 240 or 280 cm.",
  },
  {
    id: "dt-105", title: "Tulip dining table with marble top", category: "dining_table",
    maker: "Eero Saarinen for Knoll", materials: ["marble", "aluminum"], style: "American modern",
    period: "Late 20th century", circa: "c. 1990", w: 137, d: 137, h: 72, usd: 3900, location: "Miami, US",
    stock_status: "in_stock", gallery: "Low Tide Objects", listed_at: "2026-10-30",
    description: "Round Arabescato marble top on a white cast aluminum pedestal. Seats five. Small chip on the underside of the edge.",
  },
  {
    id: "dt-106", title: "Ash farmhouse dining table", category: "dining_table",
    maker: "Marrow Furniture Co.", materials: ["ash"], style: "Rustic", period: "Contemporary",
    w: 200, d: 95, h: 76, usd: 2100, location: "Austin, US", stock_status: "in_stock",
    gallery: "Pecan Street Modern", listed_at: "2026-07-15",
    description: "Thick ash top with breadboard ends on tapered legs. Seats six to eight.",
  },
  {
    id: "dt-107", title: "Black oak round dining table", category: "dining_table",
    maker: "Sato Mokko", materials: ["oak"], style: "Japandi", period: "Contemporary",
    w: 110, d: 110, h: 72, usd: 1650, location: "San Francisco, US", stock_status: "in_stock",
    gallery: "Fogline Gallery", listed_at: "2026-11-02",
    description: "Ebonized oak with visible grain, four splayed legs. Seats four in a small dining nook.",
  },
  {
    id: "dt-108", title: "Walnut slab dining table", category: "dining_table",
    maker: "Ridge & Grain", materials: ["walnut", "blackened steel"], style: "Organic modern", period: "Contemporary",
    w: 260, d: 105, h: 76, usd: 8600, location: "Austin, US", stock_status: "made_to_order", lead_time_weeks: 16,
    gallery: "Pecan Street Modern", listed_at: "2026-09-29",
    description: "Two book-matched walnut slabs joined with butterfly keys on a blackened steel base. Seats ten.",
  },

  // Dining chairs
  {
    id: "dc-101", title: "Wegner CH24 Wishbone chair, oak and paper cord", category: "dining_chair",
    maker: "Hans J. Wegner for Carl Hansen & Son", materials: ["oak", "paper cord"], style: "Scandinavian",
    period: "Contemporary", w: 55, d: 51, h: 76, usd: 1050, location: "New York, US", stock_status: "in_stock",
    gallery: "Halden & Rowe", listed_at: "2026-10-05",
    description: "Current production Wishbone chair in soaped oak with natural paper cord seat. Priced per chair.",
  },
  {
    id: "dc-102", title: "Set of six Møller Model 71 chairs", category: "dining_chair",
    maker: "Niels O. Møller for J.L. Møllers", materials: ["teak", "wool"], style: "Scandinavian",
    period: "Mid-century", circa: "c. 1962", w: 49, d: 50, h: 76, usd: 4800, unit: "set of 6",
    location: "Copenhagen, DK", stock_status: "in_stock", gallery: "Kestrel Vintage", listed_at: "2026-09-17",
    description: "Six teak dining chairs, reupholstered in charcoal wool. Sold only as a set.",
  },
  {
    id: "dc-103", title: "Breuer Cesca chair with cane seat", category: "dining_chair",
    maker: "Marcel Breuer for Gavina", materials: ["chrome steel", "cane", "beech"], style: "Bauhaus",
    period: "Late 20th century", circa: "c. 1970", w: 46, d: 56, h: 80, usd: 650, location: "Chicago, US",
    stock_status: "in_stock", gallery: "Northfold Modern", listed_at: "2026-08-21",
    description: "Cantilevered chrome frame with beech and cane seat and back. Eight available, priced per chair.",
  },
  {
    id: "dc-104", title: "Walnut spindle-back dining chair", category: "dining_chair",
    maker: "Linden & Pike", materials: ["walnut"], style: "Minimalist", period: "Contemporary",
    w: 47, d: 52, h: 79, usd: 890, location: "New York, US", stock_status: "made_to_order", lead_time_weeks: 8,
    gallery: "Halden & Rowe", listed_at: "2026-11-18",
    description: "Solid walnut chair with a carved seat and tapered spindles. Matches the round walnut pedestal table. Priced per chair.",
  },
  {
    id: "dc-105", title: "Upholstered boucle dining chair", category: "dining_chair",
    maker: "Studio Teller", materials: ["oak", "boucle"], style: "Organic modern", period: "Contemporary",
    w: 52, d: 56, h: 78, usd: 720, location: "Los Angeles, US", stock_status: "in_stock",
    gallery: "Casa Orla", listed_at: "2026-10-11",
    description: "Rounded back in ivory boucle on solid oak legs. Performance fabric. Priced per chair.",
  },
  {
    id: "dc-106", title: "Chandigarh-style cane chair", category: "dining_chair",
    maker: "Reproduction after Pierre Jeanneret", materials: ["teak", "cane"], style: "Mid-century modern",
    period: "Contemporary", w: 50, d: 55, h: 80, usd: 1100, location: "Los Angeles, US", stock_status: "in_stock",
    gallery: "Casa Orla", listed_at: "2026-07-28",
    description: "Faithful reproduction of the V-leg office chair in solid teak and hand-woven cane. Priced per chair.",
  },
  {
    id: "dc-107", title: "Black ash Windsor chair", category: "dining_chair",
    maker: "Marrow Furniture Co.", materials: ["ash"], style: "Japandi", period: "Contemporary",
    w: 48, d: 50, h: 82, usd: 540, location: "Austin, US", stock_status: "in_stock",
    gallery: "Pecan Street Modern", listed_at: "2026-09-08",
    description: "Steam-bent ash Windsor chair with a black stain. Priced per chair.",
  },
  {
    id: "dc-108", title: "Set of four Art Deco walnut dining chairs", category: "dining_chair",
    maker: "Unknown French maker", materials: ["walnut", "velvet"], style: "Art Deco", period: "Art Deco",
    circa: "c. 1935", w: 46, d: 50, h: 92, usd: 2600, unit: "set of 4", location: "Paris, FR",
    stock_status: "in_stock", gallery: "Atelier Mireaux", listed_at: "2026-11-09",
    description: "Four walnut chairs with curved backs, reupholstered in moss green velvet. Sold as a set.",
  },

  // Lounge chairs
  {
    id: "lc-101", title: "Eames lounge chair and ottoman", category: "lounge_chair",
    maker: "Charles and Ray Eames for Herman Miller", materials: ["walnut", "leather"], style: "American modern",
    period: "Late 20th century", circa: "c. 1978", w: 84, d: 85, h: 84, usd: 6900, location: "Chicago, US",
    stock_status: "in_stock", gallery: "Northfold Modern", listed_at: "2026-10-23",
    description: "Walnut shells with black leather cushions and matching ottoman. Shock mounts replaced.",
  },
  {
    id: "lc-102", title: "Wegner CH25 lounge chair", category: "lounge_chair",
    maker: "Hans J. Wegner for Carl Hansen & Son", materials: ["oak", "paper cord"], style: "Scandinavian",
    period: "Contemporary", w: 71, d: 73, h: 73, usd: 2450, location: "New York, US", stock_status: "in_stock",
    gallery: "Halden & Rowe", listed_at: "2026-10-05",
    description: "Low lounge chair with a hand-woven paper cord seat and back on an oiled oak frame.",
  },
  {
    id: "lc-103", title: "Baughman swivel tilt chair", category: "lounge_chair",
    maker: "Milo Baughman for Thayer Coggin", materials: ["chrome steel", "velvet"], style: "American modern",
    period: "Mid-century", circa: "c. 1968", w: 76, d: 80, h: 86, usd: 3200, location: "Los Angeles, US",
    stock_status: "sold", gallery: "Casa Orla", listed_at: "2026-06-20",
    description: "Swivel and tilt lounge chair on a chrome base, rust velvet. Sold, listed for reference.",
  },
  {
    id: "lc-104", title: "Curved boucle lounge chair", category: "lounge_chair",
    maker: "Atelier Brume", materials: ["boucle", "oak"], style: "Organic modern", period: "Contemporary",
    w: 85, d: 80, h: 72, usd: 1980, location: "Paris, FR", stock_status: "in_stock",
    gallery: "Atelier Mireaux", listed_at: "2026-11-14",
    description: "Wide barrel-back chair in cream boucle on a low oak plinth.",
  },
  {
    id: "lc-105", title: "Walnut and leather sling chair", category: "lounge_chair",
    maker: "Field Joinery", materials: ["walnut", "saddle leather"], style: "Organic modern", period: "Contemporary",
    w: 68, d: 80, h: 76, usd: 1450, location: "Austin, US", stock_status: "made_to_order", lead_time_weeks: 6,
    gallery: "Pecan Street Modern", listed_at: "2026-09-26",
    description: "Solid walnut frame with a thick saddle leather sling seat that softens with use.",
  },
  {
    id: "lc-106", title: "Mogensen Spanish chair", category: "lounge_chair",
    maker: "Børge Mogensen for Fredericia", materials: ["oak", "saddle leather"], style: "Scandinavian",
    period: "Mid-century", circa: "c. 1960", w: 82, d: 60, h: 67, usd: 4200, location: "Copenhagen, DK",
    stock_status: "in_stock", gallery: "Kestrel Vintage", listed_at: "2026-08-12",
    description: "Wide oak armrests and a tensioned saddle leather seat and back with lovely patina.",
  },
  {
    id: "lc-107", title: "Rattan peacock chair", category: "lounge_chair",
    maker: "Unknown maker, Philippines", materials: ["rattan"], style: "Coastal", period: "Late 20th century",
    circa: "c. 1975", w: 90, d: 70, h: 140, usd: 780, location: "Miami, US", stock_status: "in_stock",
    gallery: "Low Tide Objects", listed_at: "2026-07-07",
    description: "Tall fan-back rattan chair, structurally sound with minor weave repairs.",
  },

  // Sofas
  {
    id: "so-101", title: "Three-seat sofa in oatmeal linen", category: "sofa",
    maker: "Studio Teller", materials: ["linen", "oak"], style: "Minimalist", period: "Contemporary",
    w: 220, d: 95, h: 78, usd: 4600, location: "New York, US", stock_status: "made_to_order", lead_time_weeks: 10,
    gallery: "Halden & Rowe", listed_at: "2026-11-01",
    description: "Deep seat with feather-wrapped cushions and a slim oak base. Removable linen covers. Custom lengths available.",
  },
  {
    id: "so-102", title: "Curved boucle sofa", category: "sofa",
    maker: "Atelier Brume", materials: ["boucle"], style: "Organic modern", period: "Contemporary",
    w: 250, d: 105, h: 72, usd: 6200, location: "Paris, FR", stock_status: "in_stock",
    gallery: "Atelier Mireaux", listed_at: "2026-10-16",
    description: "Crescent-shaped sofa in ivory boucle, designed to float in the middle of a room.",
  },
  {
    id: "so-103", title: "Mogensen 2213 leather sofa", category: "sofa",
    maker: "Børge Mogensen for Fredericia", materials: ["oak", "leather"], style: "Scandinavian",
    period: "Mid-century", circa: "c. 1968", w: 204, d: 85, h: 79, usd: 7400, location: "Copenhagen, DK",
    stock_status: "in_stock", gallery: "Kestrel Vintage", listed_at: "2026-09-10",
    description: "Three-seat sofa in cognac leather with an oak frame. Cushions refilled, leather conditioned.",
  },
  {
    id: "so-104", title: "Camaleonda modular sofa, three modules", category: "sofa",
    maker: "Mario Bellini for B&B Italia", materials: ["leather"], style: "Italian modern",
    period: "Late 20th century", circa: "c. 1972", w: 270, d: 95, h: 70, usd: 14500, location: "Milan, IT",
    stock_status: "in_stock", gallery: "Studio Varenna", listed_at: "2026-08-04",
    description: "Three original modules in brown leather with the hook and ring system. Can be configured as a sofa or a corner.",
  },
  {
    id: "so-105", title: "Low-profile velvet sofa, olive", category: "sofa",
    maker: "Linden & Pike", materials: ["velvet", "walnut"], style: "American modern", period: "Contemporary",
    w: 210, d: 90, h: 74, usd: 3300, location: "Los Angeles, US", stock_status: "in_stock",
    gallery: "Casa Orla", listed_at: "2026-11-22",
    description: "Tight-back sofa in olive cotton velvet on walnut legs. Low arms and a 45 cm seat height.",
  },
  {
    id: "so-106", title: "Chesterfield sofa in aged leather", category: "sofa",
    maker: "Unknown English maker", materials: ["leather", "mahogany"], style: "Traditional", period: "Antique",
    circa: "c. 1910", w: 200, d: 90, h: 75, usd: 5800, location: "London, UK", stock_status: "in_stock",
    gallery: "Thornbury Antiques", listed_at: "2026-07-30",
    description: "Deep-buttoned Chesterfield with original horsehair stuffing and rich patina on the leather.",
  },
  {
    id: "so-107", title: "Slipcovered sofa in performance cotton", category: "sofa",
    maker: "Marrow Furniture Co.", materials: ["cotton", "pine"], style: "Coastal", period: "Contemporary",
    w: 230, d: 100, h: 85, usd: 2400, location: "Miami, US", stock_status: "in_stock",
    gallery: "Low Tide Objects", listed_at: "2026-10-08",
    description: "Relaxed sofa with washable white slipcovers and down-blend cushions.",
  },

  // Coffee tables
  {
    id: "ct-101", title: "Noguchi coffee table", category: "coffee_table",
    maker: "Isamu Noguchi for Herman Miller", materials: ["walnut", "glass"], style: "American modern",
    period: "Late 20th century", circa: "c. 1985", w: 128, d: 93, h: 40, usd: 2200, location: "New York, US",
    stock_status: "in_stock", gallery: "Halden & Rowe", listed_at: "2026-09-19",
    description: "Freeform 19 mm glass top on an interlocking walnut base.",
  },
  {
    id: "ct-102", title: "Travertine block coffee table", category: "coffee_table",
    maker: "Officina Marmi", materials: ["travertine"], style: "Italian modern", period: "Late 20th century",
    circa: "c. 1975", w: 120, d: 60, h: 32, usd: 3600, location: "Milan, IT", stock_status: "in_stock",
    gallery: "Studio Varenna", listed_at: "2026-08-08",
    description: "Low rectangular table made from three travertine blocks. Unfilled stone with natural pitting.",
  },
  {
    id: "ct-103", title: "Round walnut coffee table", category: "coffee_table",
    maker: "Hollow Oak Studio", materials: ["walnut"], style: "Japandi", period: "Contemporary",
    w: 90, d: 90, h: 38, usd: 1200, location: "San Francisco, US", stock_status: "in_stock",
    gallery: "Fogline Gallery", listed_at: "2026-10-21",
    description: "Thick round walnut top on a recessed drum base. Hard-wax oil finish.",
  },
  {
    id: "ct-104", title: "Brutalist steel and slate coffee table", category: "coffee_table",
    maker: "Unknown American maker", materials: ["steel", "slate"], style: "Brutalist", period: "Late 20th century",
    circa: "c. 1972", w: 110, d: 60, h: 38, usd: 2850, location: "Chicago, US", stock_status: "in_stock",
    gallery: "Northfold Modern", listed_at: "2026-07-24",
    description: "Torch-cut patinated steel base with an inset slate top.",
  },
  {
    id: "ct-105", title: "Danish tile-top teak coffee table", category: "coffee_table",
    maker: "Unknown Danish maker", materials: ["teak", "ceramic tile"], style: "Scandinavian", period: "Mid-century",
    circa: "c. 1965", w: 120, d: 50, h: 45, usd: 950, location: "Copenhagen, DK", stock_status: "in_stock",
    gallery: "Kestrel Vintage", listed_at: "2026-10-27",
    description: "Teak frame with a top of hand-glazed blue and white tiles.",
  },
  {
    id: "ct-106", title: "Oak and blackened steel low table", category: "coffee_table",
    maker: "Field Joinery", materials: ["white oak", "blackened steel"], style: "Industrial", period: "Contemporary",
    w: 130, d: 70, h: 40, usd: 1600, location: "Austin, US", stock_status: "made_to_order", lead_time_weeks: 6,
    gallery: "Pecan Street Modern", listed_at: "2026-11-25",
    description: "Thick white oak top on a welded blackened steel frame with a lower shelf.",
  },

  // Lamps
  {
    id: "lp-101", title: "PH 5 pendant lamp", category: "lamp",
    maker: "Poul Henningsen for Louis Poulsen", materials: ["aluminum"], style: "Scandinavian",
    period: "Contemporary", w: 50, d: 50, h: 27, usd: 1000, location: "Copenhagen, DK", stock_status: "in_stock",
    gallery: "Kestrel Vintage", listed_at: "2026-09-02",
    description: "Current production PH 5 pendant in white. Glare-free light over a dining table.",
  },
  {
    id: "lp-102", title: "Noguchi Akari 1A table lamp", category: "lamp",
    maker: "Isamu Noguchi for Ozeki", materials: ["washi paper", "bamboo", "steel"], style: "Japandi",
    period: "Contemporary", w: 25, d: 25, h: 47, usd: 310, location: "San Francisco, US", stock_status: "in_stock",
    gallery: "Fogline Gallery", listed_at: "2026-11-02",
    description: "Hand-made washi paper shade on a thin steel base. Soft ambient light.",
  },
  {
    id: "lp-103", title: "Three-arm wall-mounted lamp", category: "lamp",
    maker: "Editions Serge Mouille", materials: ["steel", "aluminum"], style: "French modern", period: "Contemporary",
    w: 160, d: 90, h: 80, usd: 9800, location: "Paris, FR", stock_status: "made_to_order", lead_time_weeks: 12,
    gallery: "Atelier Mireaux", listed_at: "2026-10-16",
    description: "Black lacquered shades on pivoting arms, hand-assembled in France.",
  },
  {
    id: "lp-104", title: "Italian brass arc floor lamp", category: "lamp",
    maker: "Unknown Italian maker", materials: ["brass", "marble", "glass"], style: "Italian modern",
    period: "Mid-century", circa: "c. 1960", w: 180, d: 40, h: 210, usd: 3400, location: "Milan, IT",
    stock_status: "in_stock", gallery: "Studio Varenna", listed_at: "2026-09-06",
    description: "Brass arc on a white marble base with an opaline glass shade. Rewired for US and EU plugs.",
  },
  {
    id: "lp-105", title: "Travertine mushroom table lamp", category: "lamp",
    maker: "Lumen Row", materials: ["travertine"], style: "Organic modern", period: "Contemporary",
    w: 30, d: 30, h: 40, usd: 780, location: "Los Angeles, US", stock_status: "in_stock",
    gallery: "Casa Orla", listed_at: "2026-11-14",
    description: "Carved travertine shade and base with a dimmable LED.",
  },
  {
    id: "lp-106", title: "Walnut and linen floor lamp", category: "lamp",
    maker: "Hollow Oak Studio", materials: ["walnut", "linen"], style: "Japandi", period: "Contemporary",
    w: 45, d: 45, h: 160, usd: 690, location: "San Francisco, US", stock_status: "in_stock",
    gallery: "Fogline Gallery", listed_at: "2026-09-14",
    description: "Turned walnut stem with a pleated linen drum shade.",
  },
  {
    id: "lp-107", title: "Art Deco alabaster ceiling light", category: "lamp",
    maker: "Unknown French maker", materials: ["alabaster", "bronze"], style: "Art Deco", period: "Art Deco",
    circa: "c. 1930", w: 40, d: 40, h: 60, usd: 2300, location: "Paris, FR", stock_status: "in_stock",
    gallery: "Atelier Mireaux", listed_at: "2026-11-09",
    description: "Carved alabaster bowl on bronze chains. Rewired.",
  },
  {
    id: "lp-108", title: "Articulated steel task lamp", category: "lamp",
    maker: "Lumen Row", materials: ["steel", "brass"], style: "Industrial", period: "Contemporary",
    w: 20, d: 45, h: 55, usd: 420, location: "Chicago, US", stock_status: "in_stock",
    gallery: "Northfold Modern", listed_at: "2026-08-25",
    description: "Desk lamp with a weighted base and brass joints. Matte black.",
  },

  // Rugs (width x depth = rug size, height = pile thickness)
  {
    id: "rg-101", title: "Antique Oushak rug, faded rose", category: "rug",
    maker: "Oushak weavers, Turkey", materials: ["wool"], style: "Traditional", period: "Antique",
    circa: "c. 1910", w: 300, d: 240, h: 1, usd: 5600, location: "London, UK", stock_status: "in_stock",
    gallery: "Thornbury Antiques", listed_at: "2026-08-18",
    description: "Hand-knotted wool in faded rose, sand and celadon. Even low pile, professionally washed.",
  },
  {
    id: "rg-102", title: "Beni Ourain rug, ivory", category: "rug",
    maker: "Beni Ourain weavers, Morocco", materials: ["wool"], style: "Moroccan", period: "Late 20th century",
    circa: "c. 1985", w: 270, d: 180, h: 2, usd: 2400, location: "New York, US", stock_status: "in_stock",
    gallery: "Halden & Rowe", listed_at: "2026-10-05",
    description: "Thick undyed wool with a loose brown diamond lattice.",
  },
  {
    id: "rg-103", title: "Hand-knotted wool and silk rug, sage", category: "rug",
    maker: "Weft & Loom", materials: ["wool", "silk"], style: "Minimalist", period: "Contemporary",
    w: 300, d: 200, h: 1, usd: 3900, location: "New York, US", stock_status: "made_to_order", lead_time_weeks: 14,
    gallery: "Halden & Rowe", listed_at: "2026-11-01",
    description: "Tone-on-tone sage with silk highlights. Custom sizes available.",
  },
  {
    id: "rg-104", title: "Flatweave jute rug", category: "rug",
    maker: "Weft & Loom", materials: ["jute"], style: "Coastal", period: "Contemporary",
    w: 240, d: 170, h: 1, usd: 690, location: "Miami, US", stock_status: "in_stock",
    gallery: "Low Tide Objects", listed_at: "2026-07-07",
    description: "Natural jute in a chunky herringbone weave. Durable and easy to layer.",
  },
  {
    id: "rg-105", title: "Swedish rollakan flatweave rug", category: "rug",
    maker: "Unknown Swedish weaver", materials: ["wool"], style: "Scandinavian", period: "Mid-century",
    circa: "c. 1955", w: 230, d: 160, h: 1, usd: 3200, location: "Copenhagen, DK", stock_status: "in_stock",
    gallery: "Kestrel Vintage", listed_at: "2026-09-23",
    description: "Geometric flatweave in rust, indigo and cream. Reversible.",
  },
  {
    id: "rg-106", title: "Abstract tufted rug, rust and cream", category: "rug",
    maker: "Weft & Loom", materials: ["wool"], style: "Postmodern", period: "Contemporary",
    w: 250, d: 200, h: 2, usd: 1850, location: "Chicago, US", stock_status: "in_stock",
    gallery: "Northfold Modern", listed_at: "2026-10-23",
    description: "Hand-tufted New Zealand wool with organic blob shapes in rust, cream and ochre.",
  },
  {
    id: "rg-107", title: "Antique Heriz rug", category: "rug",
    maker: "Heriz weavers, Iran", materials: ["wool"], style: "Traditional", period: "Antique",
    circa: "c. 1900", w: 350, d: 260, h: 1, usd: 9500, location: "London, UK", stock_status: "in_stock",
    gallery: "Thornbury Antiques", listed_at: "2026-08-18",
    description: "Large-scale geometric medallion in brick red and navy. Strong foundation, some even wear.",
  },

  // Beds (width x depth = footprint, height = headboard)
  {
    id: "bd-101", title: "Walnut platform bed, queen", category: "bed",
    maker: "Linden & Pike", materials: ["walnut"], style: "Minimalist", period: "Contemporary",
    w: 168, d: 218, h: 90, usd: 3800, location: "New York, US", stock_status: "made_to_order", lead_time_weeks: 10,
    gallery: "Halden & Rowe", listed_at: "2026-10-14",
    description: "Low walnut platform with a slatted headboard. Queen mattress, no box spring needed.",
  },
  {
    id: "bd-102", title: "Japanese oak platform bed, king", category: "bed",
    maker: "Sato Mokko", materials: ["oak"], style: "Japandi", period: "Contemporary",
    w: 200, d: 215, h: 75, usd: 2900, location: "San Francisco, US", stock_status: "in_stock",
    gallery: "Fogline Gallery", listed_at: "2026-11-02",
    description: "Floating oak platform with joinery and no metal fasteners. King mattress.",
  },
  {
    id: "bd-103", title: "Channel-tufted linen bed, queen", category: "bed",
    maker: "Studio Teller", materials: ["linen", "oak"], style: "Organic modern", period: "Contemporary",
    w: 175, d: 225, h: 120, usd: 3100, location: "Los Angeles, US", stock_status: "in_stock",
    gallery: "Casa Orla", listed_at: "2026-10-11",
    description: "Tall channel-tufted headboard in flax linen on a hidden oak frame.",
  },
  {
    id: "bd-104", title: "Mid-century walnut bed, queen", category: "bed",
    maker: "Unknown American maker", materials: ["walnut"], style: "American modern", period: "Mid-century",
    circa: "c. 1960", w: 163, d: 210, h: 95, usd: 2700, location: "Chicago, US", stock_status: "in_stock",
    gallery: "Northfold Modern", listed_at: "2026-09-29",
    description: "Walnut headboard with sculpted edges, footboard and new hardwood rails for a modern queen mattress.",
  },
  {
    id: "bd-105", title: "Brass four-poster bed", category: "bed",
    maker: "Unknown English maker", materials: ["brass", "iron"], style: "Traditional", period: "Antique",
    circa: "c. 1890", w: 160, d: 205, h: 200, usd: 4400, location: "London, UK", stock_status: "in_stock",
    gallery: "Thornbury Antiques", listed_at: "2026-07-30",
    description: "Victorian brass and iron four-poster, adapted to a standard UK king.",
  },
  {
    id: "bd-106", title: "Italian rattan bed, queen", category: "bed",
    maker: "Unknown Italian maker", materials: ["rattan", "bamboo"], style: "Coastal", period: "Late 20th century",
    circa: "c. 1970", w: 165, d: 215, h: 110, usd: 2100, location: "Miami, US", stock_status: "sold",
    gallery: "Low Tide Objects", listed_at: "2026-06-25",
    description: "Arched rattan headboard with bamboo trim. Sold, listed for reference.",
  },

  // Desks
  {
    id: "dk-101", title: "Walnut writing desk with leather inlay", category: "desk",
    maker: "Ridge & Grain", materials: ["walnut", "leather"], style: "Minimalist", period: "Contemporary",
    w: 140, d: 65, h: 75, usd: 2800, location: "Austin, US", stock_status: "in_stock",
    gallery: "Pecan Street Modern", listed_at: "2026-10-30",
    description: "Solid walnut desk with a cognac leather writing surface and two shallow drawers.",
  },
  {
    id: "dk-102", title: "George Nelson Swag Leg desk", category: "desk",
    maker: "George Nelson for Herman Miller", materials: ["walnut", "steel"], style: "American modern",
    period: "Mid-century", circa: "c. 1958", w: 99, d: 71, h: 86, usd: 3700, location: "New York, US",
    stock_status: "in_stock", gallery: "Halden & Rowe", listed_at: "2026-09-19",
    description: "Walnut desk with a pigeonhole organizer and the signature swag legs. Original finish.",
  },
  {
    id: "dk-103", title: "Danish teak desk with floating top", category: "desk",
    maker: "Unknown Danish maker", materials: ["teak"], style: "Scandinavian", period: "Mid-century",
    circa: "c. 1960", w: 150, d: 75, h: 73, usd: 2600, location: "Copenhagen, DK", stock_status: "in_stock",
    gallery: "Kestrel Vintage", listed_at: "2026-09-10",
    description: "Finished on all sides so it can float in a room. Three drawers and a bookshelf on the back.",
  },
  {
    id: "dk-104", title: "Oak and steel standing desk", category: "desk",
    maker: "Field Joinery", materials: ["white oak", "steel"], style: "Industrial", period: "Contemporary",
    w: 160, d: 80, h: 72, usd: 1900, location: "Austin, US", stock_status: "made_to_order", lead_time_weeks: 6,
    gallery: "Pecan Street Modern", listed_at: "2026-11-20",
    description: "Electric sit-stand frame (72 to 120 cm) with a solid white oak top.",
  },
  {
    id: "dk-105", title: "Art Deco macassar ebony desk", category: "desk",
    maker: "Unknown French maker", materials: ["macassar ebony", "brass"], style: "Art Deco", period: "Art Deco",
    circa: "c. 1932", w: 130, d: 65, h: 76, usd: 6400, location: "Paris, FR", stock_status: "in_stock",
    gallery: "Atelier Mireaux", listed_at: "2026-10-19",
    description: "Macassar ebony veneer with brass sabots and a gilt-tooled leather top.",
  },
  {
    id: "dk-106", title: "Compact oak writing desk", category: "desk",
    maker: "Hollow Oak Studio", materials: ["oak"], style: "Japandi", period: "Contemporary",
    w: 100, d: 50, h: 75, usd: 950, location: "San Francisco, US", stock_status: "in_stock",
    gallery: "Fogline Gallery", listed_at: "2026-08-25",
    description: "Small oak desk for a bedroom corner, with one drawer and a cable slot.",
  },
];

export const CATALOG: Piece[] = rows.map(({ usd, w, d, h, unit, ...rest }) => ({
  ...rest,
  dimensions_cm: { width: w, depth: d, height: h },
  price: { amount: usd, currency: "USD" as const },
  unit: unit ?? "each",
}));

export const PIECES_BY_ID = new Map(CATALOG.map((p) => [p.id, p]));

export function primaryImage(id: string): string {
  return `https://picsum.photos/seed/${id}/1200/900`;
}

export function allImages(id: string): string[] {
  return [primaryImage(id), ...["b", "c"].map((s) => `https://picsum.photos/seed/${id}-${s}/1200/900`)];
}

export const KNOWN_STYLES = [...new Set(CATALOG.map((p) => p.style))].sort();

/**
 * Centralized Semantic Class Configuration & Palette for MambaMPD.
 *
 * Established Semantic Classes (5 classes):
 * 0: Sea Surface -> #64748B (Slate)
 * 1: Oil Spill   -> #FF3B30 (Crimson Red)
 * 2: Look-alike  -> #F5A623 (Amber/Orange)
 * 3: Ship        -> #00B8D9 (Cyan)
 * 4: Land        -> #A66A3F (Earthy Brown)
 *
 * Used uniformly across Prediction, Ground Truth, Map Overlays,
 * Layer Management, Evaluation Metrics, and Class Legends.
 */

export const CLASS_DEFINITIONS = [
  {
    id: 0,
    name: 'Sea Surface',
    key: 'seaSurface',
    hex: '#64748B',
    rgb: [100, 116, 139],
    bgClass: 'bg-[#64748B]',
    borderClass: 'border-[#64748B]',
    textClass: 'text-[#64748B]',
    description: 'Background open water / ocean surface',
  },
  {
    id: 1,
    name: 'Oil Spill',
    key: 'oilPrediction',
    polygonKey: 'oilPolygon',
    hex: '#FF3B30',
    rgb: [255, 59, 48],
    bgClass: 'bg-[#FF3B30]',
    borderClass: 'border-[#FF3B30]',
    textClass: 'text-[#FF3B30]',
    description: 'Confirmed petroleum hydrocarbon slicks',
  },
  {
    id: 2,
    name: 'Look-alike',
    key: 'lookAlike',
    hex: '#F5A623',
    rgb: [245, 166, 35],
    bgClass: 'bg-[#F5A623]',
    borderClass: 'border-[#F5A623]',
    textClass: 'text-[#F5A623]',
    description: 'Low-wind calm waters, biogenic sheens, or algal blooms',
  },
  {
    id: 3,
    name: 'Ship',
    key: 'ship',
    hex: '#00B8D9',
    rgb: [0, 184, 217],
    bgClass: 'bg-[#00B8D9]',
    borderClass: 'border-[#00B8D9]',
    textClass: 'text-[#00B8D9]',
    description: 'Vessels, tankers, platforms, and maritime infrastructure',
  },
  {
    id: 4,
    name: 'Land',
    key: 'land',
    hex: '#A66A3F',
    rgb: [166, 106, 63],
    bgClass: 'bg-[#A66A3F]',
    borderClass: 'border-[#A66A3F]',
    textClass: 'text-[#A66A3F]',
    description: 'Coastlines, islands, sandbanks, and onshore terrain',
  },
];

export const CLASS_MAP = Object.fromEntries(
  CLASS_DEFINITIONS.map((c) => [c.id, c])
);

export const CLASS_COLORS = Object.fromEntries(
  CLASS_DEFINITIONS.map((c) => [c.id, c.hex])
);

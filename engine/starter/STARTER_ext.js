// Project additions to the Tatay toon renderer for this film. Bundled by tools/build_toon.py --look tatay
// (the import line is stripped there; tatay, SKIN and the rest are in scope).
// BUNDLE-EXPORTS: personCard, CARD_K
import { tatay } from "../../characters/tatay.js";

// A card for the engine page: 600x1000 card units, feet at (300, 975).
const CARD_K = 1.35;
const personCard = (spec, extra = {}) => (p) => { const g = p.g; g.translate(300, 975); g.scale(CARD_K, CARD_K); tatay(g, spec.o, { ...spec.opts, ...extra }); };

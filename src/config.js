// ═══════════════════════════════════════════════════════════
//  LONG NECK LEGENDS — CONFIG
// ═══════════════════════════════════════════════════════════

export const COLLECTION_ADDRESS = "2WvxCvgFUiqUSBx32c5Z5Zsbcu4ZJCE1GEaaWpbD685P";
export const SUPPLY = 3333;
export const PAGE_SIZE = 28;

// Loaded from .env at build time
export const HELIUS_KEY = import.meta.env.VITE_HELIUS_KEY || "";
export const AUCTION_HOUSE_ADDRESS = import.meta.env.VITE_AUCTION_HOUSE || "";

export const HELIUS_RPC = HELIUS_KEY
  ? `https://mainnet.helius-rpc.com/?api-key=${HELIUS_KEY}`
  : "";

export const SOLANA_RPC = HELIUS_RPC || "https://api.mainnet-beta.solana.com";

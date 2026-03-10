// ═══════════════════════════════════════════════════════════
//  HELIUS DAS API — Fetch real NFTs from the blockchain
//  Uses getAssetsByGroup with collection address
// ═══════════════════════════════════════════════════════════

import { COLLECTION_ADDRESS, HELIUS_RPC, PAGE_SIZE } from "./config.js";

function parseAsset(item) {
  const meta = item.content?.metadata || {};
  const files = item.content?.files || [];
  const links = item.content?.links || {};
  const img = links.image || files?.[0]?.cdn_uri || files?.[0]?.uri || "";
  const attrs = meta.attributes || [];

  return {
    mint: item.id,
    name: meta.name || "Long Neck Legend",
    image: img,
    attributes: attrs,
    owner: item.ownership?.owner || "",
    frozen: item.ownership?.frozen || false,
    compressed: item.compression?.compressed || false,
    creators: item.creators || [],
  };
}

/**
 * Fetch a page of NFTs from the Long Neck Legends collection
 */
export async function fetchCollectionPage(page = 1) {
  if (!HELIUS_RPC) throw new Error("HELIUS_KEY not configured");

  const res = await fetch(HELIUS_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "lnl-collection",
      method: "getAssetsByGroup",
      params: {
        groupKey: "collection",
        groupValue: COLLECTION_ADDRESS,
        page,
        limit: PAGE_SIZE,
      },
    }),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "RPC Error");

  return {
    items: (data.result?.items || []).map(parseAsset),
    total: data.result?.total || 0,
    page,
  };
}

/**
 * Fetch NFTs owned by a specific wallet from this collection
 */
export async function fetchWalletNFTs(walletAddress) {
  if (!HELIUS_RPC) throw new Error("HELIUS_KEY not configured");

  const res = await fetch(HELIUS_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "lnl-wallet",
      method: "searchAssets",
      params: {
        ownerAddress: walletAddress,
        grouping: ["collection", COLLECTION_ADDRESS],
        page: 1,
        limit: 100,
      },
    }),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "RPC Error");

  return (data.result?.items || []).map(parseAsset);
}

/**
 * Fetch a single NFT by mint address
 */
export async function fetchNFT(mintAddress) {
  if (!HELIUS_RPC) throw new Error("HELIUS_KEY not configured");

  const res = await fetch(HELIUS_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "lnl-asset",
      method: "getAsset",
      params: { id: mintAddress },
    }),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "RPC Error");

  return parseAsset(data.result);
}

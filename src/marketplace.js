// ═══════════════════════════════════════════════════════════
//  MARKETPLACE — Metaplex Auction House Trading Engine
//
//  This module handles all trading operations:
//  - List (sell) an NFT
//  - Buy an NFT
//  - Make an offer (bid)
//  - Cancel listing
//  - Cancel offer
//  - Execute sale (when bid matches listing)
//
//  The Auction House is ESCROWLESS — NFTs stay in the
//  seller's wallet until the sale actually goes through.
// ═══════════════════════════════════════════════════════════

import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Metaplex, walletAdapterIdentity } from "@metaplex-foundation/js";
import { SOLANA_RPC, AUCTION_HOUSE_ADDRESS } from "./config.js";
import { getProvider, getPublicKey } from "./wallet.js";

let _connection = null;
let _metaplex = null;
let _auctionHouse = null;

/**
 * Initialize connection and load the Auction House
 */
export async function initMarketplace() {
  if (!AUCTION_HOUSE_ADDRESS) {
    console.warn("Auction House not configured. Run: npm run setup");
    return null;
  }

  _connection = new Connection(SOLANA_RPC, "confirmed");

  // Create Metaplex instance with wallet provider
  const provider = getProvider();
  if (!provider) throw new Error("Wallet not connected");

  // Create wallet adapter compatible with Metaplex
  const walletAdapter = {
    publicKey: new PublicKey(getPublicKey()),
    signTransaction: (tx) => provider.signTransaction(tx),
    signAllTransactions: (txs) => provider.signAllTransactions?.(txs) || Promise.all(txs.map(tx => provider.signTransaction(tx))),
  };

  _metaplex = Metaplex.make(_connection).use(walletAdapterIdentity(walletAdapter));

  // Load existing Auction House
  _auctionHouse = await _metaplex.auctionHouse().findByAddress({
    address: new PublicKey(AUCTION_HOUSE_ADDRESS),
  });

  console.log("✓ Auction House loaded:", _auctionHouse.address.toBase58());
  return _auctionHouse;
}

/**
 * Get connection instance
 */
export function getConnection() {
  if (!_connection) _connection = new Connection(SOLANA_RPC, "confirmed");
  return _connection;
}

/**
 * List an NFT for sale
 * @param {string} mintAddress - NFT mint address
 * @param {number} priceSOL - Price in SOL
 * @returns {object} listing receipt
 */
export async function listNFT(mintAddress, priceSOL) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  const { listing } = await _metaplex.auctionHouse().list({
    auctionHouse: _auctionHouse,
    mintAccount: new PublicKey(mintAddress),
    price: {
      basisPoints: BigInt(Math.round(priceSOL * LAMPORTS_PER_SOL)),
      currency: { symbol: "SOL", decimals: 9 },
    },
  });

  console.log("✓ Listed:", mintAddress, "for", priceSOL, "SOL");
  return listing;
}

/**
 * Buy a listed NFT (instant buy)
 * @param {string} mintAddress - NFT mint address
 * @param {number} priceSOL - Listed price in SOL
 * @param {string} sellerAddress - Seller's wallet address
 * @returns {object} purchase receipt
 */
export async function buyNFT(mintAddress, priceSOL, sellerAddress) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  // First, create a bid at the listed price
  const { bid } = await _metaplex.auctionHouse().bid({
    auctionHouse: _auctionHouse,
    mintAccount: new PublicKey(mintAddress),
    price: {
      basisPoints: BigInt(Math.round(priceSOL * LAMPORTS_PER_SOL)),
      currency: { symbol: "SOL", decimals: 9 },
    },
    seller: new PublicKey(sellerAddress),
  });

  // Find the matching listing
  const listing = await _metaplex.auctionHouse().findListingByTradeState({
    auctionHouse: _auctionHouse,
    tradeStateAddress: bid.asset ? bid.tradeStateAddress : undefined,
  }).catch(() => null);

  // If listing found, execute the sale
  if (listing) {
    const { purchase } = await _metaplex.auctionHouse().executeSale({
      auctionHouse: _auctionHouse,
      listing,
      bid,
    });
    console.log("✓ Bought:", mintAddress, "for", priceSOL, "SOL");
    return purchase;
  }

  console.log("✓ Bid placed:", mintAddress, "for", priceSOL, "SOL");
  return bid;
}

/**
 * Make an offer (bid) on an NFT
 * @param {string} mintAddress - NFT mint address
 * @param {number} priceSOL - Offer price in SOL
 * @returns {object} bid receipt
 */
export async function makeOffer(mintAddress, priceSOL) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  const { bid } = await _metaplex.auctionHouse().bid({
    auctionHouse: _auctionHouse,
    mintAccount: new PublicKey(mintAddress),
    price: {
      basisPoints: BigInt(Math.round(priceSOL * LAMPORTS_PER_SOL)),
      currency: { symbol: "SOL", decimals: 9 },
    },
  });

  console.log("✓ Offer placed:", mintAddress, "for", priceSOL, "SOL");
  return bid;
}

/**
 * Cancel a listing
 * @param {object} listing - Listing object from findListingByReceipt
 */
export async function cancelListing(listing) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  await _metaplex.auctionHouse().cancelListing({
    auctionHouse: _auctionHouse,
    listing,
  });

  console.log("✓ Listing cancelled");
}

/**
 * Cancel a bid/offer
 * @param {object} bid - Bid object from findBidByReceipt
 */
export async function cancelOffer(bid) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  await _metaplex.auctionHouse().cancelBid({
    auctionHouse: _auctionHouse,
    bid,
  });

  console.log("✓ Offer cancelled");
}

/**
 * Find active listings for the Auction House
 */
export async function findListings() {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  const listings = await _metaplex.auctionHouse().findListings({
    auctionHouse: _auctionHouse,
  });

  return listings.filter(l => !l.canceledAt);
}

/**
 * Find active bids for a specific NFT
 */
export async function findBidsForNFT(mintAddress) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  const bids = await _metaplex.auctionHouse().findBids({
    auctionHouse: _auctionHouse,
    mint: new PublicKey(mintAddress),
  });

  return bids.filter(b => !b.canceledAt);
}

/**
 * Find listings by a specific seller
 */
export async function findListingsBySeller(sellerAddress) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  const listings = await _metaplex.auctionHouse().findListings({
    auctionHouse: _auctionHouse,
    seller: new PublicKey(sellerAddress),
  });

  return listings.filter(l => !l.canceledAt);
}

/**
 * Accept an offer on your NFT
 * @param {object} listing - Your listing
 * @param {object} bid - The bid to accept
 */
export async function acceptOffer(listing, bid) {
  if (!_metaplex || !_auctionHouse) await initMarketplace();

  const { purchase } = await _metaplex.auctionHouse().executeSale({
    auctionHouse: _auctionHouse,
    listing,
    bid,
  });

  console.log("✓ Sale executed");
  return purchase;
}

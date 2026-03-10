/**
 * ═══════════════════════════════════════════════════════════
 *  LONG NECK LEGENDS — AUCTION HOUSE SETUP
 *  Run this ONCE to create your marketplace on Solana.
 *
 *  Usage:
 *    1. Export your wallet keypair as JSON array
 *    2. Set WALLET_KEYPAIR env var or update the path below
 *    3. Run: npm run setup
 *
 *  This creates an Auction House instance owned by your wallet.
 *  Save the address it outputs — you'll put it in .env
 * ═══════════════════════════════════════════════════════════
 */

import { Connection, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Metaplex, keypairIdentity } from "@metaplex-foundation/js";
import fs from "fs";

// ── CONFIG ──────────────────────────────────────
const RPC_URL = process.env.VITE_HELIUS_KEY
  ? `https://mainnet.helius-rpc.com/?api-key=${process.env.VITE_HELIUS_KEY}`
  : "https://api.mainnet-beta.solana.com";

// Path to your wallet keypair JSON file (array of numbers)
// You can export this from Phantom: Settings → Export Private Key
// Then convert to JSON array format
const KEYPAIR_PATH = process.env.WALLET_KEYPAIR || "./wallet.json";

// Seller fee: percentage the marketplace takes on each sale
// 200 = 2%, 100 = 1%, 0 = 0% (no marketplace fee)
const SELLER_FEE_BASIS_POINTS = 0; // 0% — no platform fees, true to LNL ethos
// ────────────────────────────────────────────────

async function main() {
  console.log("\n🦒 LONG NECK LEGENDS — Auction House Setup\n");
  console.log("═".repeat(50));

  // Load wallet
  let wallet;
  try {
    const keypairData = JSON.parse(fs.readFileSync(KEYPAIR_PATH, "utf-8"));
    wallet = Keypair.fromSecretKey(new Uint8Array(keypairData));
    console.log(`✓ Wallet loaded: ${wallet.publicKey.toBase58()}`);
  } catch (e) {
    console.error(`✗ Could not load wallet from ${KEYPAIR_PATH}`);
    console.error("  Export your Phantom wallet keypair as a JSON file.");
    console.error("  Format: [number, number, number, ...] (64 numbers)");
    process.exit(1);
  }

  // Connect
  const connection = new Connection(RPC_URL, "confirmed");
  const balance = await connection.getBalance(wallet.publicKey);
  console.log(`✓ Connected to Solana mainnet`);
  console.log(`✓ Balance: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);

  if (balance < 0.05 * LAMPORTS_PER_SOL) {
    console.error("✗ Need at least 0.05 SOL to create Auction House");
    process.exit(1);
  }

  // Create Metaplex instance
  const metaplex = Metaplex.make(connection).use(keypairIdentity(wallet));

  console.log(`\n  Creating Auction House...`);
  console.log(`  Fee: ${SELLER_FEE_BASIS_POINTS / 100}%`);
  console.log(`  Authority: ${wallet.publicKey.toBase58()}`);

  try {
    const { auctionHouse } = await metaplex.auctionHouse().create({
      sellerFeeBasisPoints: SELLER_FEE_BASIS_POINTS,
      requiresSignOff: false, // Users can trade without authority approval
      canChangeSalePrice: false,
    });

    console.log("\n═".repeat(50));
    console.log("🎉 AUCTION HOUSE CREATED!\n");
    console.log(`  Address:     ${auctionHouse.address.toBase58()}`);
    console.log(`  Authority:   ${auctionHouse.authorityAddress.toBase58()}`);
    console.log(`  Fee Account: ${auctionHouse.feeAccountAddress.toBase58()}`);
    console.log(`  Treasury:    ${auctionHouse.treasuryAccountAddress.toBase58()}`);
    console.log(`  Fee:         ${auctionHouse.sellerFeeBasisPoints / 100}%`);
    console.log(`\n  ➜ Add this to your .env file:\n`);
    console.log(`  VITE_AUCTION_HOUSE=${auctionHouse.address.toBase58()}`);
    console.log("\n═".repeat(50));
  } catch (e) {
    console.error("✗ Failed to create Auction House:", e.message);
    process.exit(1);
  }
}

main().catch(console.error);

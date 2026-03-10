# 🦒 Long Neck Legends — Decentralized Marketplace

Your own NFT marketplace on longnecklegends.xyz. No Magic Eden. No middlemen. No platform fees. Powered by **Metaplex Auction House** on Solana.

**Collection:** `2WvxCvgFUiqUSBx32c5Z5Zsbcu4ZJCE1GEaaWpbD685P`

---

## How It Works

```
┌──────────────────────────────────────────────────┐
│  longnecklegends.xyz/marketplace.html            │
│                                                  │
│  ┌─────────┐  ┌──────────┐  ┌────────────────┐  │
│  │ Phantom  │→ │ Helius   │→ │ Auction House  │  │
│  │ Wallet   │  │ DAS API  │  │ (on-chain)     │  │
│  │ Connect  │  │ NFT Data │  │ Buy/Sell/List  │  │
│  └─────────┘  └──────────┘  └────────────────┘  │
│                                                  │
│  User connects  →  sees all 3,333 NFTs with     │
│  real art/traits →  buys/sells P2P on Solana    │
└──────────────────────────────────────────────────┘
```

**User flow (just like Magic Eden):**
1. User connects Phantom/Solflare wallet
2. Browses all 3,333 Long Necks with real art, traits, owners
3. Clicks BUY → Phantom pops up → signs transaction → NFT transfers
4. Or lists their own NFT → sets price → it's live on your marketplace
5. NFTs stay in seller's wallet until sold (escrowless)

---

## Setup Guide (One-Time)

### Step 1: Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/lnl-marketplace.git
cd lnl-marketplace
npm install
```

### Step 2: Get Your Keys

You need two free API keys:

| Key | Where | Purpose |
|-----|-------|---------|
| Helius API Key | [helius.dev](https://helius.dev) | Fetches NFT data from blockchain |
| (none needed) | Metaplex Auction House is on-chain | Handles all trading |

Create your `.env` file:
```bash
cp .env.example .env
```

Edit `.env`:
```
VITE_HELIUS_KEY=your_helius_key_here
VITE_AUCTION_HOUSE=
```

### Step 3: Create Your Auction House (One-Time)

This creates your marketplace's on-chain trading contract. Run once.

1. Export your team wallet keypair to a JSON file (Phantom → Settings → Export)
2. Save it as `wallet.json` in the project root
3. Run:

```bash
npm run setup
```

It will output something like:
```
🎉 AUCTION HOUSE CREATED!
  Address: HauS3...xYz123
  ➜ Add this to your .env file:
  VITE_AUCTION_HOUSE=HauS3...xYz123
```

4. Add that address to your `.env`

**⚠️ This costs ~0.05 SOL and only needs to be done ONCE.**

### Step 4: Test Locally

```bash
npm run dev
```

Open `http://localhost:5173` — the full marketplace with real NFTs and trading.

### Step 5: Build for Production

```bash
npm run build
```

This creates `dist/index.html` — rename it:
```bash
mv dist/index.html dist/marketplace.html
```

### Step 6: Deploy to Your Site

Upload `marketplace.html` to your site alongside your other pages:

```
longnecklegends.xyz/
├── index.html
├── starternecks.html
├── music.html
├── hotsaucemint.html
├── store.html
├── dashboard.html
└── marketplace.html  ← your decentralized marketplace
```

Push to GitHub, done. Live at `longnecklegends.xyz/marketplace.html`

---

## Project Structure

```
lnl-marketplace/
├── index.html              ← HTML template with site nav
├── package.json            ← Dependencies
├── vite.config.js          ← Builds to single HTML file
├── .env                    ← Your keys (gitignored)
├── .env.example            ← Template
├── scripts/
│   └── setup-auction-house.js  ← One-time Auction House creation
└── src/
    ├── main.js             ← Entry point
    ├── config.js           ← Collection address, keys, constants
    ├── wallet.js           ← Phantom/Solflare/Backpack connect
    ├── helius.js           ← Fetch NFTs from blockchain (DAS API)
    ├── marketplace.js      ← Auction House: list, buy, offer, cancel
    └── ui.js               ← Full marketplace UI
```

## Architecture

| Layer | Tool | What It Does |
|-------|------|-------------|
| Wallet | Phantom/Solflare provider | User signs in, signs transactions |
| NFT Data | Helius DAS API | Fetches all 3,333 NFTs with art & metadata |
| Trading | Metaplex Auction House | On-chain program for list/buy/sell/offer |
| UI | Vanilla JS + Vite | Renders marketplace, compiles to 1 file |

## What's the Auction House?

It's an **open-source Solana program by Metaplex** — the same protocol Magic Eden and other marketplaces use. Key features:

- **Escrowless** — NFTs stay in the seller's wallet until sold
- **No platform fees** — you set the fee to 0%
- **Trustless** — all trades happen on-chain via smart contract
- **Creator royalties** — automatically enforced
- **Your instance** — you own and control it

## Trading Functions

| Action | What Happens |
|--------|-------------|
| **List** | Seller sets price → NFT stays in wallet → listing created on-chain |
| **Buy** | Buyer pays SOL → Auction House transfers NFT → seller receives SOL |
| **Offer** | Buyer deposits SOL into escrow → waits for seller to accept |
| **Cancel Listing** | Seller removes listing → on-chain state cleared |
| **Accept Offer** | Seller accepts → sale executes → NFT transfers |

## Security

- `.env` is gitignored — keys never touch GitHub
- `wallet.json` is gitignored — keypair never exposed
- Auction House is on-chain — trustless, audited by Metaplex
- Users sign every transaction in their wallet — no auto-approval

---

Built for the Long Neck Legends community 🦒
No shortcuts. No surrender. Just pure American grit on-chain.

// ═══════════════════════════════════════════════════════════
//  MARKETPLACE UI — Full interface rendered in vanilla JS
// ═══════════════════════════════════════════════════════════

import { COLLECTION_ADDRESS, SUPPLY, AUCTION_HOUSE_ADDRESS, HELIUS_KEY } from "./config.js";
import { fetchCollectionPage, fetchWalletNFTs } from "./helius.js";
import { listNFT, buyNFT, makeOffer, cancelListing, findListings, initMarketplace } from "./marketplace.js";
import * as wallet from "./wallet.js";

const $ = (s) => document.querySelector(s);
const short = (a, s = 4, e = 4) => (a ? `${a.slice(0, s)}…${a.slice(-e)}` : "");

// ── App State ──
let state = {
  tab: "market",       // market | my-nfts
  nfts: [],
  myNfts: [],
  listings: [],        // active Auction House listings
  total: 0,
  page: 1,
  loading: false,
  myLoading: false,
  error: null,
  selectedNft: null,
  showWalletModal: false,
  showListModal: null,   // NFT to list
  showBuyModal: null,    // NFT to buy
  showOfferModal: null,  // NFT to offer on
  toast: null,
  search: "",
};

// ── Toast ──
function showToast(msg, duration = 3500) {
  state.toast = msg;
  render();
  setTimeout(() => { state.toast = null; render(); }, duration);
}

// ── Data Fetching ──
async function loadCollection(page = 1) {
  state.loading = true;
  state.error = null;
  render();
  try {
    const data = await fetchCollectionPage(page);
    state.nfts = data.items;
    state.total = data.total;
    state.page = page;

    // Try to load active listings
    if (AUCTION_HOUSE_ADDRESS && wallet.isConnected()) {
      try {
        state.listings = await findListings();
      } catch (e) {
        console.warn("Could not fetch listings:", e.message);
      }
    }
  } catch (e) {
    state.error = e.message;
  }
  state.loading = false;
  render();
}

async function loadMyNFTs() {
  if (!wallet.isConnected()) return;
  state.myLoading = true;
  render();
  try {
    state.myNfts = await fetchWalletNFTs(wallet.getPublicKey());
  } catch (e) {
    console.error("Error loading wallet NFTs:", e);
  }
  state.myLoading = false;
  render();
}

// ── Trading Actions ──
async function handleList(nft, priceSOL) {
  try {
    await initMarketplace();
    await listNFT(nft.mint, priceSOL);
    showToast(`Listed ${nft.name} for ${priceSOL} SOL`);
    await loadMyNFTs();
  } catch (e) {
    showToast(`Error: ${e.message}`);
  }
}

async function handleBuy(nft, priceSOL, seller) {
  try {
    await initMarketplace();
    await buyNFT(nft.mint, priceSOL, seller);
    showToast(`Bought ${nft.name} for ${priceSOL} SOL`);
    await loadCollection(state.page);
  } catch (e) {
    showToast(`Error: ${e.message}`);
  }
}

async function handleOffer(nft, priceSOL) {
  try {
    await initMarketplace();
    await makeOffer(nft.mint, priceSOL);
    showToast(`Offer placed on ${nft.name} for ${priceSOL} SOL`);
  } catch (e) {
    showToast(`Error: ${e.message}`);
  }
}

// ── Check if NFT has an active listing ──
function getListingForNFT(mint) {
  return state.listings.find(l => l.asset?.address?.toBase58() === mint || l.asset?.mint?.address?.toBase58() === mint);
}

// ─────────────────────────────────────────
//  RENDER
// ─────────────────────────────────────────
export function render() {
  const app = $("#app");
  if (!app) return;
  app.innerHTML = "";

  // Toast
  if (state.toast) {
    app.insertAdjacentHTML("beforeend", `
      <div style="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2000;background:var(--grn);color:#000;padding:10px 24px;border-radius:8px;font-family:var(--d);font-size:14px;letter-spacing:2px;box-shadow:0 4px 20px var(--grna);animation:up .25s">${state.toast}</div>
    `);
  }

  // Ticker
  const tickerText = `  ★ LONG NECK LEGENDS — ${state.total || SUPPLY} ON-CHAIN — DECENTRALIZED P2P — POWERED BY AUCTION HOUSE — NO PLATFORM FEES  ★  `;
  app.insertAdjacentHTML("beforeend", `
    <div class="ticker"><div class="ticker-inner"><span>${tickerText}</span><span>${tickerText}</span></div></div>
  `);

  // Hero
  app.insertAdjacentHTML("beforeend", `
    <div style="padding:34px 16px 16px;text-align:center;background:radial-gradient(ellipse at center,var(--rb) 0%,transparent 65%)">
      <h1 style="font-family:var(--m);font-size:clamp(22px,4.5vw,44px);color:#fff;line-height:1.1;margin-bottom:6px">
        <span class="neon">BUY & SELL</span> LONG NECKS
      </h1>
      <p style="font-size:10px;color:var(--g2);max-width:440px;margin:0 auto 10px;line-height:1.6">
        Decentralized P2P marketplace on Solana. Powered by Metaplex Auction House. No platform fees.
      </p>
      <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 10px;background:rgba(0,255,136,.04);border:1px solid rgba(0,255,136,.08);border-radius:6px;font-size:8px;color:var(--grn)">
        <span class="dot-sm"></span> ${AUCTION_HOUSE_ADDRESS ? "AUCTION HOUSE LIVE" : "BROWSE MODE"} • ${short(COLLECTION_ADDRESS, 6, 4)}
      </div>
      <div style="display:flex;justify-content:center;gap:12px;margin-top:18px;flex-wrap:wrap">
        <div class="stat-card"><div style="font-family:var(--d);font-size:20px;color:var(--r);letter-spacing:2px">${state.total || "—"}</div><div style="font-size:8px;color:var(--g3);text-transform:uppercase;letter-spacing:3px">ON-CHAIN</div></div>
        <div class="stat-card"><div style="font-family:var(--d);font-size:20px;color:var(--r);letter-spacing:2px">${state.listings.length || "—"}</div><div style="font-size:8px;color:var(--g3);text-transform:uppercase;letter-spacing:3px">LISTED</div></div>
        <div class="stat-card"><div style="font-family:var(--d);font-size:20px;color:var(--r);letter-spacing:2px">${SUPPLY}</div><div style="font-size:8px;color:var(--g3);text-transform:uppercase;letter-spacing:3px">SUPPLY</div></div>
      </div>
    </div>
  `);

  // Tab bar
  const tabHtml = `
    <div style="display:flex;gap:4px;justify-content:center;padding:0 16px 10px">
      <button class="tab-btn ${state.tab === 'market' ? 'active' : ''}" data-tab="market">BROWSE ALL</button>
      <button class="tab-btn ${state.tab === 'my-nfts' ? 'active' : ''}" data-tab="my-nfts">MY LONG NECKS</button>
    </div>
  `;
  app.insertAdjacentHTML("beforeend", tabHtml);
  app.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      if (state.tab === "my-nfts" && wallet.isConnected() && !state.myNfts.length) loadMyNFTs();
      render();
    });
  });

  // ── Market Tab ──
  if (state.tab === "market") {
    renderMarketTab(app);
  }

  // ── My NFTs Tab ──
  if (state.tab === "my-nfts") {
    renderMyNFTsTab(app);
  }

  // ── Footer ──
  app.insertAdjacentHTML("beforeend", `
    <footer class="site-footer">
      <div style="font-family:var(--m);font-size:11px;color:var(--g3);letter-spacing:2px;margin-bottom:8px">LONG NECK LEGENDS © 2026</div>
      <a href="https://x.com/longnecklegends" target="_blank">X / TWITTER</a>
      <a href="https://discord.gg/ZPjf8n9unZ" target="_blank">DISCORD</a>
      <a href="/">HOME</a>
    </footer>
  `);

  // ── Modals ──
  renderModals(app);
}

function renderMarketTab(app) {
  // Search bar
  const toolbar = document.createElement("div");
  toolbar.style.cssText = "padding:0 16px 10px;max-width:1400px;margin:0 auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap";
  toolbar.innerHTML = `
    <input class="input" id="search-input" placeholder="Search by name..." value="${state.search}" style="max-width:260px;flex:1 1 200px">
    <div style="flex:1"></div>
    <span style="font-size:10px;color:var(--g3)">${state.total > 0 ? `Page ${state.page} of ${Math.ceil(state.total / 28)}` : ""}</span>
  `;
  app.appendChild(toolbar);
  toolbar.querySelector("#search-input")?.addEventListener("input", (e) => {
    state.search = e.target.value;
    render();
  });

  // Error
  if (state.error) {
    app.insertAdjacentHTML("beforeend", `
      <div style="margin:12px 16px;padding:18px;background:var(--rb);border:1px solid rgba(255,0,60,.15);border-radius:10px;text-align:center;max-width:500px;margin-left:auto;margin-right:auto">
        <div style="font-family:var(--d);color:var(--r);font-size:14px;letter-spacing:2px;margin-bottom:6px">ERROR</div>
        <div style="font-size:11px;color:var(--g2);margin-bottom:10px">${state.error}</div>
        <button class="btn-ghost" id="retry-btn" style="font-size:11px">RETRY</button>
      </div>
    `);
    $("#retry-btn")?.addEventListener("click", () => loadCollection(state.page));
    return;
  }

  // Loading skeletons
  if (state.loading) {
    const grid = document.createElement("div");
    grid.className = "nft-grid";
    for (let i = 0; i < 12; i++) {
      grid.insertAdjacentHTML("beforeend", `
        <div class="nft-card"><div class="sk" style="height:230px"></div><div style="padding:14px"><div class="sk" style="height:14px;width:55%;margin-bottom:10px"></div><div class="sk" style="height:12px;width:40%"></div></div></div>
      `);
    }
    app.appendChild(grid);
    return;
  }

  // Filter
  const filtered = state.search
    ? state.nfts.filter(n => n.name.toLowerCase().includes(state.search.toLowerCase()))
    : state.nfts;

  // Grid
  const grid = document.createElement("div");
  grid.className = "nft-grid";

  filtered.forEach((nft, i) => {
    const listing = getListingForNFT(nft.mint);
    const isYours = wallet.isConnected() && nft.owner === wallet.getPublicKey();
    const price = listing ? (Number(listing.price.basisPoints) / 1e9).toFixed(2) : null;

    const card = document.createElement("div");
    card.className = "nft-card";
    card.style.animation = `up .35s ease ${Math.min(i * .025, .5)}s both`;
    card.innerHTML = `
      <div class="nft-img-wrap">
        ${nft.image ? `<img src="${nft.image}" alt="${nft.name}" loading="lazy" class="nft-img" onerror="this.style.display='none'">` : `<span style="font-size:44px;opacity:.07;display:flex;align-items:center;justify-content:center;height:100%">🦒</span>`}
        ${isYours ? `<div class="yours-badge">YOURS</div>` : ""}
        ${price ? `<div class="badge" style="color:var(--r);font-weight:700">${price} SOL</div>` : ""}
      </div>
      <div class="nft-info">
        <div class="nft-name">${nft.name}</div>
        <div class="nft-owner">Owner: ${short(nft.owner, 4, 3)}</div>
        ${price ? `<div style="font-family:var(--d);font-size:16px;color:var(--r);letter-spacing:2px;margin-top:4px">${price} SOL</div>` : ""}
      </div>
    `;
    card.addEventListener("click", () => { state.selectedNft = { ...nft, listing, price }; render(); });
    grid.appendChild(card);
  });

  app.appendChild(grid);

  // Pagination
  if (state.total > 0) {
    const pages = Math.ceil(state.total / 28);
    const pag = document.createElement("div");
    pag.style.cssText = "display:flex;justify-content:center;gap:10px;padding:10px 16px 40px;align-items:center";
    pag.innerHTML = `
      <button class="btn-ghost" id="prev-btn" ${state.page <= 1 ? "disabled" : ""} style="padding:10px 20px">← PREV</button>
      <span style="font-family:var(--d);font-size:15px;color:var(--g1);letter-spacing:2px">PAGE ${state.page} of ${pages}</span>
      <button class="btn-ghost" id="next-btn" ${state.page >= pages ? "disabled" : ""} style="padding:10px 20px">NEXT →</button>
    `;
    app.appendChild(pag);
    $("#prev-btn")?.addEventListener("click", () => loadCollection(state.page - 1));
    $("#next-btn")?.addEventListener("click", () => loadCollection(state.page + 1));
  }
}

function renderMyNFTsTab(app) {
  const container = document.createElement("div");
  container.style.cssText = "padding:20px 16px;max-width:1100px;margin:0 auto";

  if (!wallet.isConnected()) {
    container.innerHTML = `
      <div style="text-align:center;padding:50px 20px">
        <div style="font-size:44px;opacity:.12;margin-bottom:14px">🦒</div>
        <div style="font-family:var(--d);font-size:18px;color:var(--g2);letter-spacing:3px;margin-bottom:14px">CONNECT YOUR WALLET</div>
        <button class="wallet-btn" id="connect-my-btn" style="margin:0 auto"><span style="font-size:15px">👻</span> CONNECT</button>
      </div>
    `;
    app.appendChild(container);
    $("#connect-my-btn")?.addEventListener("click", () => { state.showWalletModal = true; render(); });
    return;
  }

  if (state.myLoading) {
    container.innerHTML = `<div class="spinner" style="margin:40px auto"></div>`;
    app.appendChild(container);
    return;
  }

  container.innerHTML = `<h2 style="font-family:var(--d);font-size:24px;letter-spacing:4px;color:#fff;margin-bottom:6px">MY <span style="color:var(--r)">LONG NECKS</span></h2>`;
  container.insertAdjacentHTML("beforeend", `<p style="font-size:10px;color:var(--g2);margin-bottom:16px">${state.myNfts.length} NFT${state.myNfts.length !== 1 ? "s" : ""} in ${short(wallet.getPublicKey(), 6, 4)}</p>`);

  if (state.myNfts.length === 0) {
    container.insertAdjacentHTML("beforeend", `<div style="text-align:center;padding:30px;color:var(--g2)">No Long Neck Legends found in this wallet</div>`);
    app.appendChild(container);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "nft-grid";

  state.myNfts.forEach((nft, i) => {
    const card = document.createElement("div");
    card.className = "nft-card";
    card.style.animation = `up .35s ease ${i * .05}s both`;
    card.innerHTML = `
      <div class="nft-img-wrap" style="height:200px">
        ${nft.image ? `<img src="${nft.image}" alt="${nft.name}" loading="lazy" class="nft-img">` : ""}
      </div>
      <div class="nft-info">
        <div class="nft-name">${nft.name}</div>
        <button class="btn-primary list-btn" data-mint="${nft.mint}" style="font-size:12px;padding:9px;margin-top:8px">LIST FOR SALE</button>
      </div>
    `;
    grid.appendChild(card);
  });

  container.appendChild(grid);
  app.appendChild(container);

  // Attach list button handlers
  app.querySelectorAll(".list-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const nft = state.myNfts.find(n => n.mint === btn.dataset.mint);
      if (nft) { state.showListModal = nft; render(); }
    });
  });
}

function renderModals(app) {
  // ── Wallet Connect Modal ──
  if (state.showWalletModal) {
    const wallets = wallet.getWallets();
    const overlay = document.createElement("div");
    overlay.className = "modal-bg";
    overlay.innerHTML = `
      <div class="modal" style="max-width:360px;padding:28px" onclick="event.stopPropagation()">
        <h3 style="font-family:var(--d);font-size:22px;letter-spacing:4px;color:#fff;margin-bottom:4px">CONNECT WALLET</h3>
        <p style="font-size:10px;color:var(--g2);margin-bottom:18px;line-height:1.5">Trade Long Neck Legends peer-to-peer on Solana.</p>
        <div style="display:flex;flex-direction:column;gap:7px">
          ${wallets.map(w => `
            <button class="wallet-option" data-wallet="${w.name}" style="display:flex;align-items:center;gap:12px;padding:13px 16px;background:#080808;border:1px solid #1a1a1a;border-radius:10px;color:#fff;cursor:pointer;font-size:13px;font-family:var(--f);width:100%;text-align:left;transition:all .2s">
              <span style="font-size:22px">${w.icon}</span>
              <span style="flex:1">${w.name}</span>
              <span style="font-size:10px;color:${w.installed ? 'var(--grn)' : 'var(--g2)'}">${w.installed ? '✓' : 'Get →'}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `;
    overlay.addEventListener("click", (e) => { if (e.target === overlay) { state.showWalletModal = false; render(); } });
    app.appendChild(overlay);

    overlay.querySelectorAll(".wallet-option").forEach(btn => {
      btn.addEventListener("click", async () => {
        try {
          await wallet.connect(btn.dataset.wallet);
          state.showWalletModal = false;
          showToast(`${btn.dataset.wallet} connected`);
          if (state.tab === "my-nfts") loadMyNFTs();
        } catch (e) {
          showToast(e.message);
        }
      });
    });
  }

  // ── List Modal ──
  if (state.showListModal) {
    const nft = state.showListModal;
    const overlay = document.createElement("div");
    overlay.className = "modal-bg";
    overlay.innerHTML = `
      <div class="modal" style="max-width:380px;padding:28px" onclick="event.stopPropagation()">
        <h3 style="font-family:var(--d);font-size:22px;letter-spacing:4px;color:#fff;margin-bottom:16px">LIST FOR SALE</h3>
        <div style="display:flex;gap:14px;margin-bottom:18px">
          <div style="width:70px;height:70px;border-radius:8px;overflow:hidden;flex-shrink:0;background:#060606">
            ${nft.image ? `<img src="${nft.image}" style="width:100%;height:100%;object-fit:cover">` : ""}
          </div>
          <div>
            <div style="font-family:var(--d);font-size:18px;color:#fff;letter-spacing:2px">${nft.name}</div>
          </div>
        </div>
        <label style="font-size:9px;color:var(--g2);letter-spacing:2px;display:block;margin-bottom:6px">PRICE (SOL)</label>
        <input class="input" id="list-price" type="number" step="0.01" min="0" placeholder="0.00" style="margin-bottom:16px;font-size:18px;font-family:var(--d);letter-spacing:2px;padding:14px">
        <button class="btn-primary" id="confirm-list-btn">LIST FOR SALE</button>
        <button id="cancel-list" style="margin-top:10px;width:100%;padding:10px;background:none;border:1px solid var(--bdr);border-radius:8px;color:var(--g2);cursor:pointer;font-size:11px;font-family:var(--f)">Cancel</button>
      </div>
    `;
    overlay.addEventListener("click", (e) => { if (e.target === overlay) { state.showListModal = null; render(); } });
    app.appendChild(overlay);

    $("#confirm-list-btn")?.addEventListener("click", () => {
      const price = parseFloat($("#list-price")?.value);
      if (price > 0) {
        state.showListModal = null;
        handleList(nft, price);
      }
    });
    $("#cancel-list")?.addEventListener("click", () => { state.showListModal = null; render(); });
  }

  // ── NFT Detail Modal ──
  if (state.selectedNft) {
    const nft = state.selectedNft;
    const isYours = wallet.isConnected() && nft.owner === wallet.getPublicKey();
    const overlay = document.createElement("div");
    overlay.className = "modal-bg";
    overlay.innerHTML = `
      <div class="modal" style="max-width:860px" onclick="event.stopPropagation()">
        <button class="modal-close" id="close-detail">✕</button>
        <div class="modal-img">
          ${nft.image ? `<img src="${nft.image}" alt="${nft.name}">` : `<span style="font-size:52px;opacity:.1">🦒</span>`}
        </div>
        <div class="modal-info">
          <h2 style="font-family:var(--d);font-size:28px;color:#fff;letter-spacing:3px;line-height:1;margin-bottom:14px">${nft.name}</h2>
          <div style="font-size:10px;color:var(--g2);margin-bottom:14px">
            Owner: <span style="color:var(--g1)">${short(nft.owner, 8, 6)}</span>
            ${isYours ? '<span class="tg" style="margin-left:6px;background:var(--grna);color:var(--grn)">YOU</span>' : ""}
          </div>
          ${nft.price ? `
            <div style="margin-bottom:14px">
              <div style="font-size:9px;color:var(--g2);letter-spacing:2px">LISTED PRICE</div>
              <div style="font-family:var(--d);font-size:28px;color:var(--r);letter-spacing:2px">${nft.price} SOL</div>
            </div>
          ` : ""}
          ${nft.attributes?.length ? `
            <div style="margin-bottom:16px">
              <div style="font-size:10px;color:var(--g2);letter-spacing:2px;margin-bottom:6px">TRAITS</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px">
                ${nft.attributes.map(a => `<div class="trait"><span class="trait-k">${a.trait_type}: </span><span class="trait-v">${a.value}</span></div>`).join("")}
              </div>
            </div>
          ` : ""}
          <div style="display:flex;gap:8px">
            ${nft.price && wallet.isConnected() && !isYours ? `<button class="btn-primary" id="buy-btn" style="flex:1">BUY FOR ${nft.price} SOL</button>` : ""}
            ${wallet.isConnected() && !isYours ? `<button class="btn-ghost" id="offer-btn" style="flex:1">MAKE OFFER</button>` : ""}
            ${isYours && !nft.price ? `<button class="btn-primary" id="list-detail-btn" style="flex:1">LIST FOR SALE</button>` : ""}
          </div>
          ${!wallet.isConnected() ? `<div style="font-size:10px;color:var(--g2);text-align:center;margin-top:10px;padding:10px;background:var(--rb);border-radius:8px">Connect wallet to trade</div>` : ""}
          <div style="font-size:8px;color:var(--g3);margin-top:14px;word-break:break-all;line-height:1.6">Mint: ${nft.mint}</div>
        </div>
      </div>
    `;
    overlay.addEventListener("click", (e) => { if (e.target === overlay) { state.selectedNft = null; render(); } });
    app.appendChild(overlay);

    $("#close-detail")?.addEventListener("click", () => { state.selectedNft = null; render(); });
    $("#buy-btn")?.addEventListener("click", () => { handleBuy(nft, nft.price, nft.owner); state.selectedNft = null; });
    $("#offer-btn")?.addEventListener("click", () => {
      const amount = prompt("Enter offer amount in SOL:");
      if (amount && parseFloat(amount) > 0) {
        handleOffer(nft, parseFloat(amount));
        state.selectedNft = null;
      }
    });
    $("#list-detail-btn")?.addEventListener("click", () => {
      state.selectedNft = null;
      state.showListModal = nft;
      render();
    });
  }
}

// ── Init ──
export function init() {
  // Wallet change listener
  wallet.onWalletChange(({ connected }) => {
    render();
    if (connected && state.tab === "my-nfts") loadMyNFTs();
  });

  // Setup wallet connect button in nav
  render();
  loadCollection(1);

  // Re-render when wallet btn in header is clicked
  document.addEventListener("click", (e) => {
    if (e.target.closest("#header-wallet-btn")) {
      if (wallet.isConnected()) {
        wallet.disconnect();
        showToast("Disconnected");
      } else {
        state.showWalletModal = true;
        render();
      }
    }
  });
}

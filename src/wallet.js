// ═══════════════════════════════════════════════════════════
//  WALLET CONNECTION — Phantom, Solflare, Backpack
//  Detects wallet providers and handles connect/disconnect
// ═══════════════════════════════════════════════════════════

const WALLETS = [
  { name: "Phantom",   icon: "👻", color: "#AB47FF", detect: () => window?.phantom?.solana },
  { name: "Solflare",  icon: "🔥", color: "#FC8C03", detect: () => window?.solflare },
  { name: "Backpack",  icon: "🎒", color: "#E33E3F", detect: () => window?.backpack },
];

let _provider = null;
let _publicKey = null;
let _walletName = null;
let _listeners = [];

export function getWallets() {
  return WALLETS.map(w => ({
    ...w,
    installed: !!w.detect(),
  }));
}

export function getPublicKey() {
  return _publicKey;
}

export function getWalletName() {
  return _walletName;
}

export function getProvider() {
  return _provider;
}

export function isConnected() {
  return !!_publicKey;
}

export function onWalletChange(fn) {
  _listeners.push(fn);
  return () => { _listeners = _listeners.filter(l => l !== fn); };
}

function _notify() {
  _listeners.forEach(fn => fn({
    publicKey: _publicKey,
    walletName: _walletName,
    connected: !!_publicKey,
  }));
}

export async function connect(walletName) {
  const wallet = WALLETS.find(w => w.name === walletName);
  if (!wallet) throw new Error(`Unknown wallet: ${walletName}`);

  const provider = wallet.detect();
  if (!provider) throw new Error(`${walletName} not installed. Get it at ${walletName.toLowerCase()}.app`);

  try {
    // Phantom and compatible wallets
    const resp = await provider.connect();
    _provider = provider;
    _publicKey = resp.publicKey.toString();
    _walletName = walletName;

    // Listen for disconnect
    provider.on?.("disconnect", () => {
      _provider = null;
      _publicKey = null;
      _walletName = null;
      _notify();
    });

    _notify();
    return _publicKey;
  } catch (e) {
    throw new Error(`User rejected connection: ${e.message}`);
  }
}

export async function disconnect() {
  if (_provider?.disconnect) {
    await _provider.disconnect();
  }
  _provider = null;
  _publicKey = null;
  _walletName = null;
  _notify();
}

// Sign and send a transaction via the connected wallet
export async function signAndSendTransaction(transaction, connection) {
  if (!_provider) throw new Error("No wallet connected");

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = new (await import("@solana/web3.js")).PublicKey(_publicKey);

  const signed = await _provider.signTransaction(transaction);
  const sig = await connection.sendRawTransaction(signed.serialize());
  await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight });
  return sig;
}

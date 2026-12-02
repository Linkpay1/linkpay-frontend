// Supported assets & currencies for LinkPay.
//
// HONEST SCOPE (LinkPay SRS/SAD + this MVP):
// - PRIMARY FIAT: Kenyan shilling (KES). Internal wallets are KES and
//   SIMULATED in the MVP (no real-money custody; BR-14 / SAD §15.1).
// - STABLECOINS: shown as supported ASSETS on Stellar where a testnet
//   stablecoin asset exists. The Stellar layer records asset_code + issuer;
//   in this MVP only native XLM is actually submitted on testnet, and no
//   real stablecoin is issued, custodied, or converted. Real-money stablecoin
//   settlement needs a licensed provider + partner arrangements.
// - BLOCKCHAIN: Stellar TESTNET only (no mainnet, no real value).

export const PRIMARY_FIAT = { code: "KES", name: "Kenyan shilling", symbol: "KSh", country: "Kenya" } as const;

export const SUPPORTED_FIAT = [
  { code: "KES", name: "Kenyan shilling", symbol: "KSh" },
] as const;

export const STABLECOINS = [
  { code: "USDC", name: "USD Coin", type: "stablecoin" },
  { code: "USDT", name: "Tether", type: "stablecoin" },
] as const;

export const BLOCKCHAIN_ASSETS = [
  { code: "XLM", name: "Stellar Lumens", type: "native", network: "Stellar Testnet" },
  { code: "USDC", name: "USD Coin (Stellar)", type: "stablecoin", network: "Stellar Testnet" },
] as const;

export type AssetKind = "fiat" | "stablecoin" | "native";

export function assetKind(code: string): AssetKind {
  const c = (code || "").toUpperCase();
  if (c === "KES" || c === "USD" || c === "EUR") return "fiat";
  if (STABLECOINS.some((s) => s.code === c) || c === "USDC" || c === "USDT" || c === "PYUSD" || c === "DAI") return "stablecoin";
  return "native";
}

export const KES_FORMAT = new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 2 });

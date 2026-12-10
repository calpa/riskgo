import { analyzePortfolio } from "../src/lib/risk";
import type { AssetPosition, PortfolioAnalysis } from "../src/lib/types";

const wsol = "So11111111111111111111111111111111111111112";
const usdc = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const jup = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
const tail = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";

export function demoAnalysis(wallet = "Demo7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgA"): PortfolioAnalysis {
  const assets: AssetPosition[] = [
    {
      id: wsol,
      mint: wsol,
      symbol: "SOL",
      name: "Solana",
      decimals: 9,
      amount: 382.4,
      priceUsd: 141.2,
      valueUsd: 54002.88,
      marketCapUsd: 78_000_000_000,
      liquidityUsd: 210_000_000,
      volume24hUsd: 4_800_000_000,
      priceChange24h: -2.1,
      assetClass: "sol",
      verified: true,
      tokenAccountCount: 1,
      pools: [
        { id: "solana_pool_sol_orca", address: "Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE", name: "SOL / USDC", reserveUsd: 34_000_000, volume24hUsd: 120_000_000, tokenBalance: 120_000, tokenSide: "base", priceChange24h: -2.1 },
        { id: "solana_pool_sol_raydium", address: "58oQChx4yWmvKdwLLZzBi4ChoCc2rejCUWBlp6nbZEDJ", name: "SOL / USDC", reserveUsd: 18_000_000, volume24hUsd: 74_000_000, tokenBalance: 72_000, tokenSide: "base", priceChange24h: -2.1 },
      ],
    },
    {
      id: usdc,
      mint: usdc,
      symbol: "USDC",
      name: "USD Coin",
      decimals: 6,
      amount: 31880,
      priceUsd: 1,
      valueUsd: 31880,
      marketCapUsd: 74_000_000_000,
      liquidityUsd: 310_000_000,
      volume24hUsd: 9_000_000_000,
      priceChange24h: 0.01,
      assetClass: "stablecoin",
      verified: true,
      tokenAccountCount: 1,
      pools: [{ id: "solana_pool_usdc", address: "BGm1tC59kZghdW2W2z2PY3Lr5JtP7hAn5J5wvJTn3cX5", name: "USDC / SOL", reserveUsd: 55_000_000, volume24hUsd: 180_000_000, tokenBalance: 25_000_000, tokenSide: "base", priceChange24h: 0 }],
    },
    {
      id: jup,
      mint: jup,
      symbol: "JUP",
      name: "Jupiter",
      decimals: 6,
      amount: 9800,
      priceUsd: 0.42,
      valueUsd: 4116,
      marketCapUsd: 1_400_000_000,
      liquidityUsd: 8_200_000,
      volume24hUsd: 84_000_000,
      priceChange24h: -7.8,
      assetClass: "major",
      verified: true,
      tokenAccountCount: 1,
      pools: [{ id: "solana_pool_jup", address: "C1pKZT3cTnn6xj8V5Q8X4oQ6UcWQfZk2H1sQz8kH6D2P", name: "JUP / USDC", reserveUsd: 3_900_000, volume24hUsd: 12_000_000, tokenBalance: 4_800_000, tokenSide: "base", priceChange24h: -7.8 }],
    },
    {
      id: tail,
      mint: tail,
      symbol: "TAIL",
      name: "Long Tail Example",
      decimals: 6,
      amount: 4_500_000,
      priceUsd: 0.00082,
      valueUsd: 3690,
      marketCapUsd: 8_000_000,
      fdvUsd: 19_000_000,
      liquidityUsd: 118_000,
      volume24hUsd: 42_000,
      priceChange24h: -31.4,
      assetClass: "long-tail",
      verified: true,
      tokenAccountCount: 1,
      pools: [{ id: "solana_pool_tail", address: "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZnyHcA8vYH", name: "TAIL / SOL", reserveUsd: 118_000, volume24hUsd: 42_000, tokenBalance: 7_500_000, tokenSide: "base", priceChange24h: -31.4 }],
    },
    {
      id: "unknown-spam",
      mint: "Spam1111111111111111111111111111111111111",
      symbol: "UNKNOWN",
      name: "Unverified token",
      decimals: 6,
      amount: 250_000,
      assetClass: "unknown",
      verified: false,
      tokenAccountCount: 1,
      pools: [],
    },
  ];

  return analyzePortfolio({
    wallet,
    assets,
    solBalance: 381.9,
    tokenAccounts: 5,
    truncated: false,
    evidence: [
      { id: "demo-rpc", source: "solana-rpc", subject: wallet, endpoint: "getTokenAccountsByOwner", observedAt: new Date().toISOString(), note: "Demo fixture shaped like Solana jsonParsed token-account output" },
      { id: "demo-cg", source: "coingecko", subject: "solana token batch", endpoint: "/onchain/networks/solana/tokens/multi/:addresses", observedAt: new Date().toISOString(), note: "Demo fixture shaped like CoinGecko token and top-pool response" },
      { id: "demo-risk", source: "riskgo", subject: "stress", endpoint: "riskgo deterministic risk engine", observedAt: new Date().toISOString(), note: "Risk calculations are deterministic and reproducible from the evidence payload" },
    ],
    warnings: ["Demo mode uses fixture data. Connect COINGECKO_API_KEY for live wallet analysis."],
  });
}

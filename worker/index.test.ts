import { describe, expect, it } from "vitest";
import { normalizePools, readTokenHoldings } from "./index";

describe("worker integrations", () => {
  it("parses jsonParsed SPL token account balances", () => {
    const result = readTokenHoldings([
      {
        id: "spl",
        result: {
          value: [
            {
              account: {
                data: {
                  parsed: {
                    info: {
                      mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
                      tokenAmount: { uiAmount: 12.5, decimals: 6 },
                    },
                  },
                },
              },
            },
          ],
        },
      },
    ]);

    expect(result.tokenAccounts).toBe(1);
    expect(result.holdings.get("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")).toEqual({ amount: 12.5, accounts: 1, decimals: 6 });
  });

  it("normalizes top-pool composition for exit-impact calculations", () => {
    const mint = "TokenMint11111111111111111111111111111111";
    const pools = normalizePools(
      {
        attributes: { address: mint },
        relationships: { top_pools: { data: [{ id: `solana_pool1`, type: "pool" }] } },
      },
      [
        {
          id: "solana_pool1",
          attributes: {
            address: "pool1",
            name: "TAIL / SOL",
            reserve_in_usd: "10000",
            volume_usd: { h24: "1200" },
            base_token_balance: "400",
            price_change_percentage: { h24: "-8.5" },
          },
          relationships: {
            base_token: { data: { id: `solana_${mint}`, type: "token" } },
            quote_token: { data: { id: "solana_sol", type: "token" } },
          },
        },
      ],
    );

    expect(pools).toHaveLength(1);
    expect(pools[0]).toMatchObject({ tokenSide: "base", tokenBalance: 400, reserveUsd: 10000, volume24hUsd: 1200, priceChange24h: -8.5 });
  });
});

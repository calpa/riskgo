# Jupiter executable-quote benchmark

Generated: 2026-12-10T13:26:57.547Z
Source analysis: `/tmp/riskgo-live.json`
Quote endpoint: `https://lite-api.jup.ag/swap/v1/quote`

This benchmark compares RiskGo's pool-derived exit-impact estimate with Jupiter's executable-route `priceImpactPct` for the same full asset amount. It is a validation aid, not a trading recommendation.

| Asset | Value USD | RiskGo impact % | Jupiter impact % | Abs error pp | Model/Jupiter ratio | Routes | Status |
|---|---:|---:|---:|---:|---:|---:|---|
| RAY | 14.2167 | 0.0005 | 0.0001 | 0.0004 | 5.55 | 3 | quoted |
| compassSOL | 8.7225 | 2.8061 | 0.0000 | 2.8061 | — | 2 | quoted |
| GRUG | 3.7624 | — | — | — | — | — | HTTP 400: {"error":"The token B1NmAMNoMnqUWRRbDsH85RSSW7HCsQBGgY7111G1mr6H is not tradable","errorCode":"TOKEN_NOT_TRADABLE"} |
| SOL | 3.7580 | 0.0021 | 0.0001 | 0.0020 | 34.87 | 1 | quoted |
| ADTv1 | 1.4914 | 0.5408 | — | — | — | — | HTTP 400: {"error":"The token ADTv1dri1ymmQjndQPMsmWUwcWbfvPS7siyj7V7EFuP5 is not tradable","errorCode":"TOKEN_NOT_TRADABLE"} |
| DWH | 0.1903 | — | — | — | — | — | HTTP 400: {"error":"The token DEVwHJ57QMPPArD2CyjboMbdWvjEMjXRigYpaUNDTD7o is not tradable","errorCode":"TOKEN_NOT_TRADABLE"} |
| MIXOOR | 0.0859 | — | 0.0198 | — | — | 1 | quoted |
| UP | 0.0269 | — | 1.0000 | — | — | 2 | quoted |
| DREAM | 0.0000 | — | 1.0000 | — | — | 2 | quoted |

Quoted assets: 6/9
Comparable assets: 3/9
Mean absolute error: 0.9362 percentage points
Median model/Jupiter ratio: 34.87

Caveats: Jupiter may route across multiple venues and use liquidity absent from CoinGecko's returned top pools. Jupiter price impact is route-specific and time-varying. Unsupported or illiquid assets may not return a route. Full-position liquidation can exceed block/transaction limits in practice.

```json
{
  "generatedAt": "2026-12-10T13:26:57.550Z",
  "rows": [
    {
      "symbol": "RAY",
      "mint": "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
      "valueUsd": 14.216732111712846,
      "amount": 11.971988,
      "modelImpactPct": 0.0005332752558752027,
      "jupiterImpactPct": 0.00009607798431655533,
      "absErrorPct": 0.0004371972715586474,
      "ratio": 5.550441754878837,
      "routePlanCount": 3,
      "routeLabels": [
        "Raydium CLMM",
        "Whirlpool",
        "Meteora DLMM"
      ],
      "status": "quoted"
    },
    {
      "symbol": "compassSOL",
      "mint": "Comp4ssDzXcLeu2MnLuGNNFC4cmLPMng8qWHPvzAMU1h",
      "valueUsd": 8.72251352816579,
      "amount": 0.118540126,
      "modelImpactPct": 2.806074464995888,
      "jupiterImpactPct": 0,
      "absErrorPct": 2.806074464995888,
      "routePlanCount": 2,
      "routeLabels": [
        "Sanctum Infinity",
        "BisonFi"
      ],
      "status": "quoted"
    },
    {
      "symbol": "GRUG",
      "mint": "B1NmAMNoMnqUWRRbDsH85RSSW7HCsQBGgY7111G1mr6H",
      "valueUsd": 3.7624416966964302,
      "status": "HTTP 400: {\"error\":\"The token B1NmAMNoMnqUWRRbDsH85RSSW7HCsQBGgY7111G1mr6H is not tradable\",\"errorCode\":\"TOKEN_NOT_TRADABLE\"}"
    },
    {
      "symbol": "SOL",
      "mint": "So11111111111111111111111111111111111111112",
      "valueUsd": 3.758005665154164,
      "amount": 0.062527099,
      "modelImpactPct": 0.0020807307410275156,
      "jupiterImpactPct": 0.00005967474087017057,
      "absErrorPct": 0.002021056000157345,
      "ratio": 34.86786386813795,
      "routePlanCount": 1,
      "routeLabels": [
        "BisonFi"
      ],
      "status": "quoted"
    },
    {
      "symbol": "ADTv1",
      "mint": "ADTv1dri1ymmQjndQPMsmWUwcWbfvPS7siyj7V7EFuP5",
      "valueUsd": 1.491400919453517,
      "modelImpactPct": 0.540846956641852,
      "status": "HTTP 400: {\"error\":\"The token ADTv1dri1ymmQjndQPMsmWUwcWbfvPS7siyj7V7EFuP5 is not tradable\",\"errorCode\":\"TOKEN_NOT_TRADABLE\"}"
    },
    {
      "symbol": "DWH",
      "mint": "DEVwHJ57QMPPArD2CyjboMbdWvjEMjXRigYpaUNDTD7o",
      "valueUsd": 0.19027135958870123,
      "status": "HTTP 400: {\"error\":\"The token DEVwHJ57QMPPArD2CyjboMbdWvjEMjXRigYpaUNDTD7o is not tradable\",\"errorCode\":\"TOKEN_NOT_TRADABLE\"}"
    },
    {
      "symbol": "MIXOOR",
      "mint": "CdqUsAfihtKntBsXPrFaovYyr642zKmZmLxzwWQfsoar",
      "valueUsd": 0.0858932418595881,
      "amount": 448.99461,
      "jupiterImpactPct": 0.019812214147227298,
      "routePlanCount": 1,
      "routeLabels": [
        "Meteora DAMM v2"
      ],
      "status": "quoted"
    },
    {
      "symbol": "UP",
      "mint": "FpHDetML58XDejfQH84dSLaUxATqwRXAo4PugXChDnQG",
      "valueUsd": 0.02688333140408605,
      "amount": 4110.236134803,
      "jupiterImpactPct": 1,
      "routePlanCount": 2,
      "routeLabels": [
        "Meteora",
        "BisonFi"
      ],
      "status": "quoted"
    },
    {
      "symbol": "DREAM",
      "mint": "8hrZax9eVqdLB1duN2fJ3ji4FwbddPsb96uauEMroBm8",
      "valueUsd": 0.000001575937676663073,
      "amount": 0.3,
      "jupiterImpactPct": 1,
      "routePlanCount": 2,
      "routeLabels": [
        "Raydium",
        "Raydium"
      ],
      "status": "quoted"
    }
  ],
  "meanAbsError": 0.936177572755868,
  "medianRatio": 34.86786386813795
}
```

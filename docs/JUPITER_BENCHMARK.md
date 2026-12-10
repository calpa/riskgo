# Jupiter executable-quote benchmark

Generated: 2026-12-10T13:42:04.339Z
Source analysis: `validation/results/exchange-cold-wallet.json`
Quote endpoint: `https://lite-api.jup.ag/swap/v1/quote`

This benchmark compares RiskGo's pool-derived exit-impact estimate with Jupiter's executable-route `priceImpactPct` for the same full asset amount. It is a validation aid, not a trading recommendation.

| Asset | Value USD | RiskGo impact % | Jupiter impact % | Abs error pp | Model/Jupiter ratio | Routes | Status |
|---|---:|---:|---:|---:|---:|---:|---|
| SOL | 539479791.4977 | 99.9666 | 0.9851 | 98.9815 | 101.48 | 3 | quoted |
| USD1 | 498189526.1500 | 98.3626 | — | — | — | — | HTTP 400: {"error":"No routes found","errorCode":"NO_ROUTES_FOUND"} |
| BNSOL | 262117226.1694 | 99.9999 | 0.9997 | 99.0002 | 100.03 | 3 | quoted |
| TRUMP | 43335058.8756 | 94.5324 | 0.9948 | 93.5376 | 95.03 | 1 | quoted |
| PUMP | 32877681.7720 | 78.3223 | 0.7674 | 77.5549 | 102.06 | 3 | quoted |
| RENDER | 29313669.3362 | 99.5454 | — | — | — | — | HTTP 400: {"error":"No routes found","errorCode":"NO_ROUTES_FOUND"} |
| PENGU | 19072396.9635 | 93.4450 | 0.9582 | 92.4868 | 97.52 | 4 | quoted |
| RAY | 18912209.0720 | 87.6807 | 0.7977 | 86.8830 | 109.92 | 5 | quoted |
| Bonk | 15756526.2636 | 99.1509 | 0.9944 | 98.1565 | 99.71 | 4 | quoted |
| ETH | 15273166.3576 | — | — | — | — | — | HTTP 400: {"error":"No routes found","errorCode":"NO_ROUTES_FOUND"} |
| $WIF | 12993847.9844 | 88.4613 | 0.8859 | 87.5754 | 99.86 | 4 | quoted |
| JUP | 12246384.5040 | 94.6388 | 0.9981 | 93.6407 | 94.82 | 4 | quoted |

Quoted assets: 9/12
Comparable assets: 9/12
Mean absolute error: 91.9796 percentage points
Median model/Jupiter ratio: 99.86

Caveats: Jupiter may route across multiple venues and use liquidity absent from CoinGecko's returned top pools. Jupiter price impact is route-specific and time-varying. Unsupported or illiquid assets may not return a route. Full-position liquidation can exceed block/transaction limits in practice.

```json
{
  "generatedAt": "2026-12-10T13:42:04.349Z",
  "rows": [
    {
      "symbol": "SOL",
      "mint": "So11111111111111111111111111111111111111112",
      "valueUsd": 539479791.4977218,
      "amount": 9000003.432443311,
      "modelImpactPct": 99.96663455422727,
      "jupiterImpactPct": 0.9851314266472911,
      "absErrorPct": 98.98150312757998,
      "ratio": 101.47542942005701,
      "routePlanCount": 3,
      "routeLabels": [
        "Raydium",
        "Pump.fun Amm",
        "StepN"
      ],
      "status": "quoted"
    },
    {
      "symbol": "USD1",
      "mint": "USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB",
      "valueUsd": 498189526.15000004,
      "modelImpactPct": 98.36257161135215,
      "status": "HTTP 400: {\"error\":\"No routes found\",\"errorCode\":\"NO_ROUTES_FOUND\"}"
    },
    {
      "symbol": "BNSOL",
      "mint": "BNso1VUJnh4zcfpZa6986Ea66P6TCp59hvtNJ8b1X85",
      "valueUsd": 262117226.16939998,
      "amount": 3800000,
      "modelImpactPct": 99.99990570339546,
      "jupiterImpactPct": 0.9996616081902895,
      "absErrorPct": 99.00024409520516,
      "ratio": 100.0337563072244,
      "routePlanCount": 3,
      "routeLabels": [
        "Sanctum Infinity",
        "Saber",
        "BisonFi"
      ],
      "status": "quoted"
    },
    {
      "symbol": "TRUMP",
      "mint": "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN",
      "valueUsd": 43335058.875599995,
      "amount": 57000000,
      "modelImpactPct": 94.53237575675425,
      "jupiterImpactPct": 0.9947646322186499,
      "absErrorPct": 93.5376111245356,
      "ratio": 95.02989219260459,
      "routePlanCount": 1,
      "routeLabels": [
        "Raydium CLMM"
      ],
      "status": "quoted"
    },
    {
      "symbol": "PUMP",
      "mint": "pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn",
      "valueUsd": 32877681.772000004,
      "amount": 13000000000.000002,
      "modelImpactPct": 78.3223335087712,
      "jupiterImpactPct": 0.7674045283918324,
      "absErrorPct": 77.55492898037936,
      "ratio": 102.06133872170774,
      "routePlanCount": 3,
      "routeLabels": [
        "Pump.fun Amm",
        "Whirlpool",
        "BisonFi"
      ],
      "status": "quoted"
    },
    {
      "symbol": "RENDER",
      "mint": "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof",
      "valueUsd": 29313669.33621565,
      "modelImpactPct": 99.54540042915745,
      "status": "HTTP 400: {\"error\":\"No routes found\",\"errorCode\":\"NO_ROUTES_FOUND\"}"
    },
    {
      "symbol": "PENGU",
      "mint": "2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv",
      "valueUsd": 19072396.9635,
      "amount": 5700000000,
      "modelImpactPct": 93.44500819887658,
      "jupiterImpactPct": 0.9582499785614816,
      "absErrorPct": 92.4867582203151,
      "ratio": 97.51631650350318,
      "routePlanCount": 4,
      "routeLabels": [
        "Pump.fun Amm",
        "Whirlpool",
        "BisonFi",
        "Whirlpool"
      ],
      "status": "quoted"
    },
    {
      "symbol": "RAY",
      "mint": "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
      "valueUsd": 18912209.072,
      "amount": 16000000,
      "modelImpactPct": 87.68069399826274,
      "jupiterImpactPct": 0.7976520423538265,
      "absErrorPct": 86.88304195590891,
      "ratio": 109.92348711290443,
      "routePlanCount": 5,
      "routeLabels": [
        "Raydium",
        "Raydium",
        "BisonFi",
        "Raydium",
        "Raydium CLMM"
      ],
      "status": "quoted"
    },
    {
      "symbol": "Bonk",
      "mint": "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
      "valueUsd": 15756526.263618143,
      "amount": 8346946754592.07,
      "modelImpactPct": 99.15085078735314,
      "jupiterImpactPct": 0.9943659648630526,
      "absErrorPct": 98.15648482249009,
      "ratio": 99.71263527810761,
      "routePlanCount": 4,
      "routeLabels": [
        "Bonkswap",
        "BisonFi",
        "Bonkswap",
        "Raydium"
      ],
      "status": "quoted"
    },
    {
      "symbol": "ETH",
      "mint": "HVsTZQBmomA6PvRbHfqFs897ApeLTdjKDE41CDNx6Pxk",
      "valueUsd": 15273166.357588092,
      "status": "HTTP 400: {\"error\":\"No routes found\",\"errorCode\":\"NO_ROUTES_FOUND\"}"
    },
    {
      "symbol": "$WIF",
      "mint": "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
      "valueUsd": 12993847.984428432,
      "amount": 109101533.702538,
      "modelImpactPct": 88.46133003161535,
      "jupiterImpactPct": 0.8858828879521955,
      "absErrorPct": 87.57544714366315,
      "ratio": 99.85668674118124,
      "routePlanCount": 4,
      "routeLabels": [
        "Raydium",
        "BisonFi",
        "GoonFi V2",
        "WhaleStreet"
      ],
      "status": "quoted"
    },
    {
      "symbol": "JUP",
      "mint": "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      "valueUsd": 12246384.503999999,
      "amount": 60000000,
      "modelImpactPct": 94.63880196761723,
      "jupiterImpactPct": 0.9981301165349881,
      "absErrorPct": 93.64067185108223,
      "ratio": 94.81609701965124,
      "routePlanCount": 4,
      "routeLabels": [
        "Meteora",
        "Meteora",
        "Raydium",
        "BisonFi"
      ],
      "status": "quoted"
    }
  ],
  "meanAbsError": 91.97963236901774,
  "medianRatio": 99.85668674118124
}
```

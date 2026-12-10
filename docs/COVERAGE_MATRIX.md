# CoinGecko Solana coverage matrix

Generated: 2026-12-10T13:51:00.478Z
Unique mints/assets sampled: 486
Sources: production validation outputs in `validation/results/`.

Coverage definitions:

- `native`: native SOL/WSOL handling, not a contract-mint enrichment result
- `full`: detailed CoinGecko token record plus pool-composition evidence
- `partial`: detailed CoinGecko token record without pool-composition evidence
- `wallet-price-only`: wallet-balance row had price/value, but detailed token/pool record was unavailable
- `missing`: no detailed token/pool record and no reliable wallet-level price

| Coverage | Count | Share |
|---|---:|---:|
| native | 1 | 0.2% |
| full | 265 | 54.5% |
| partial | 198 | 40.7% |
| missing | 22 | 4.5% |

## Missing or wallet-price-only sample

| Asset | Symbol | Source case | Value USD | Coverage |
|---|---|---|---:|---|
| 6eJu3qL3jtDub1YhEk4zqnLwY9UQTdwKSTSggHomaWqm | 6eJu…aWqm | retail-long-tail-spam | — | missing |
| WtfHFYYJd5qymLNecroyhbi47JJz1s5md88XN8zGDmn | WtfH…GDmn | retail-long-tail-spam | — | missing |
| GDgpiBZYYgNntxF5qZ4nSf2KTimfpotYydCttM3ZpwNu | GDgp…pwNu | retail-long-tail-spam | — | missing |
| 4uNQ8FZEWEpdHkNw91uzDBaZEZHveGNXaKMrHxVLeukk | 4uNQ…eukk | retail-long-tail-spam | — | missing |
| GgP9fE86Y5F2ZzWppX1ASbrn4NdsLAyySJ5hHaDC7bKt | GgP9…7bKt | retail-long-tail-spam | — | missing |
| 4tjFJKCNvu2ZJNob9sM9jTXuyCiLWEd1XKBAxzqc1jmZ | 4tjF…1jmZ | retail-long-tail-spam | — | missing |
| 4yhZevZZUiPUu2ywqDJfYoL16xH1zck2TWMHhag1SmVT | 4yhZ…SmVT | retail-long-tail-spam | — | missing |
| 6QdnEPzuMW7TeqEKYKzKdugBefEJNYzrmLvygeeRQn4A | 6Qdn…Qn4A | retail-long-tail-spam | — | missing |
| 6V39zqr18eGZ1qnEdNsbgdfTCD7ktwEnj8qwy9gHDK2z | 6V39…DK2z | retail-long-tail-spam | — | missing |
| 6jZPXWryFvKwqHR8X9czzNrvo7AJ68jQ2djy8S5dfQNi | 6jZP…fQNi | retail-long-tail-spam | — | missing |
| 7ZTDZaCaop4wt41NT94fNmN1ewtubJFFHAEATWk6YDHf | 7ZTD…YDHf | retail-long-tail-spam | — | missing |
| 7kpP35KB3MB638fkQmw4wEcTjYCAkLLGaNoaAAcRK4zD | 7kpP…K4zD | retail-long-tail-spam | — | missing |
| 9W9r3T3sWpQiXxMAuf2kfPE8Wb4iLStJvRUJdjutXrw7 | 9W9r…Xrw7 | retail-long-tail-spam | — | missing |
| AQE8fWWAjzEWQGGKVMpYDNiRQ9NSVi7BKUGS4vzdyNwZ | AQE8…yNwZ | retail-long-tail-spam | — | missing |
| AUZZjCaEx8SUGBwboD8s5ZTyuHwqC2L6YqswUb3Fr4PC | AUZZ…r4PC | retail-long-tail-spam | — | missing |
| Ehr8MPd17mkgBusNCwnYgY4RF2przmUBYvuQ8VH9ApBe | Ehr8…ApBe | retail-long-tail-spam | — | missing |
| G2AoPKjQ2LX9K3Y9A9PthhRZWMj1uiRcWAChzVCkCDAh | G2Ao…CDAh | retail-long-tail-spam | — | missing |
| HeguUqCM3g2MgsBvzKwcqCzYpQnSmMFmsG2cbYJpC1B2 | Hegu…C1B2 | retail-long-tail-spam | — | missing |
| 3AB1pytdM2nbucDjARurkJXnBKYZjGa9ziLQGQpUm7xF | 3AB1…m7xF | retail-long-tail-spam | — | missing |
| 2REQ3xxtH19z5XZyjnaS91ZoLmZSHR44tq5NaPQxMGwJ | 2REQ…MGwJ | retail-long-tail-spam | — | missing |

Interpretation: missing coverage is not hidden. It contributes to verification penalties, committee findings, warnings, and long-tail risk grouping. Large validation wallets intentionally over-represent liquid majors in top positions; the retail sample is more important for unsupported long-tail coverage.

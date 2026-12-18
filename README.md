# DemandPilot

Turn a sales file into a forecast with an honest range, and a suggestion of how much to order. Runs in the browser: figures are never uploaded.

![A forecast sentence, the chart behind it and the order it suggests](docs/demo.png)

## What it does

- Reads CSV or JSON, finds the date, product and quantity columns, and adds up days, weeks or months
- States the forecast as one sentence with an 80% range, then shows the chart and the table
- Tries itself on your own past and says when simply repeating the last season does better
- Works out an order from the stock at hand and the delivery time

## Results

Scored on 8,437 real series of the [M4 competition](https://github.com/Mcompetitions/M4-methods) that were not used to choose the method. OWA is the competition's measure: below 1 is better than repeating the last value with its season.

| Series | Last value | Damped trend | Theta | **DemandPilot** | Outcomes inside the 80% range |
| --- | ---: | ---: | ---: | ---: | ---: |
| Monthly (4,800) | 1.000 | 0.928 | 0.906 | **0.904** | 80.6% |
| Quarterly (2,400) | 1.000 | 0.894 | 0.919 | **0.886** | 77.9% |
| Weekly (180) | 1.000 | **0.884** | 0.969 | 0.916 | 88.8% |
| Daily (1,057) | 1.000 | 1.016 | 0.994 | **0.962** | 85.6% |

- **The gain over a simple rule is 4% to 11%.** That is normal for this problem: the winner of M4, a neural network trained on all 100,000 series, scored 0.821 overall.
- On weekly series the damped trend alone is better than the average used here.
- A forecast takes under a millisecond, so hundreds of products update as you click.

[Full report](reports/benchmark.md)

## How it works

```mermaid
flowchart LR
    A[Sales file] --> B[Sum per day, week or month]
    B --> C{Does the season pass a test?}
    C -->|yes| D[Take the season out]
    C -->|no| E[Series as it is]
    D --> F[Average of Theta and damped trend]
    E --> F
    F --> G[Put the season back, add the range]
    G --> H[Order: wait, stock, range]
```

- **Statistical methods, not a neural network.** A shop has dozens of points per product, and these methods need no training on other data.
- **The width of the range was fitted on separate M4 series** and then checked on the ones above.
- Periods without a sale count as zero. A last period that is not over yet is left out.

## Limits

- It knows past sales only: no promotions, empty shelves, competitors or weather.
- Tết moves between January and February. The monthly season does not follow it.
- M4 holds business and economic series, not shop sales of single products, which are often noisier. The test on your own past is the better guide.

## Run it

Needs Node 22:

```bash
npm install
npm run dev
```

Checks: `npm test`, `npm run bench` (downloads the M4 data, about 250 MB), and `npm run build && npm run e2e`.

The site is static. To publish it on GitHub Pages, open Settings > Pages and set Source to GitHub Actions.

## The earlier version

[`python/`](python) holds the Streamlit prototype with ridge regression and inventory review.

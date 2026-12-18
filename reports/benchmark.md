# Results

Real series from the [M4 forecasting competition](https://github.com/Mcompetitions/M4-methods), scored with its measures. OWA below 1 means better than repeating the last value with the seasonal pattern. Lower is better everywhere. "DemandPilot" is the average of Theta and the damped trend.

### Monthly, 4,800 series, 18 steps ahead

| Method | sMAPE | MASE | OWA |
| --- | ---: | ---: | ---: |
| Last value | 14.51 | 1.051 | 1.000 |
| Smoothing | 13.59 | 1.012 | 0.950 |
| Damped trend | 13.55 | 0.968 | 0.928 |
| Theta | 13.00 | 0.962 | 0.906 |
| **DemandPilot** | 13.10 | 0.953 | **0.904** |

### Quarterly, 2,400 series, 8 steps ahead

| Method | sMAPE | MASE | OWA |
| --- | ---: | ---: | ---: |
| Last value | 10.83 | 1.358 | 1.000 |
| Smoothing | 10.46 | 1.334 | 0.974 |
| Damped trend | 10.11 | 1.161 | 0.894 |
| Theta | 10.18 | 1.220 | 0.919 |
| **DemandPilot** | 9.92 | 1.161 | **0.886** |

### Weekly, 180 series, 13 steps ahead

| Method | sMAPE | MASE | OWA |
| --- | ---: | ---: | ---: |
| Last value | 9.54 | 2.915 | 1.000 |
| Smoothing | 9.28 | 2.826 | 0.971 |
| Damped trend | 9.06 | 2.383 | 0.884 |
| Theta | 9.61 | 2.712 | 0.969 |
| **DemandPilot** | 9.25 | 2.510 | **0.916** |

### Daily, 1,057 series, 14 steps ahead

| Method | sMAPE | MASE | OWA |
| --- | ---: | ---: | ---: |
| Last value | 2.89 | 3.095 | 1.000 |
| Smoothing | 2.89 | 3.101 | 1.002 |
| Damped trend | 2.99 | 3.083 | 1.016 |
| Theta | 2.93 | 3.013 | 0.994 |
| **DemandPilot** | 2.75 | 3.007 | **0.962** |

## Does the 80% range hold 80% of what happened?

| Series | Outcomes inside the range | Time a series, all methods |
| --- | ---: | ---: |
| Monthly | 80.6% | 0.6 ms |
| Quarterly | 77.9% | 0.3 ms |
| Weekly | 88.8% | 0.7 ms |
| Daily | 85.6% | 0.6 ms |

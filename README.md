# Weekly sales forecast

Forecasts FreshPoint's weekly sales 10 weeks ahead, behind a REST API.

How the model was chosen, with charts: [analysis/sales-forecast.md](analysis/sales-forecast.md).

## Model

1. Convert each week to sales per full working week (Czech holidays, Easter, Christmas shutdown; weeks run Tuesday to Monday).
2. Fit a straight line for the long-term growth.
3. Shift it by how far the last 4 weeks were off the line, fading by 10 % per week ahead.
4. Multiply by the working days of each future week.

| Method | Error (WAPE) | After the lockdown |
| --- | ---: | ---: |
| **This model** | **13.4 %** | **8.4 %** |
| ARIMA, per working day | 14.0 % | 9.6 % |
| Prophet, per working day | 14.5 % | 11.2 % |
| Naive (last week) | 23.1 % | 17.8 % |

## Run

Requires Node.js 24.2 or newer.

```bash
npm install
npm start    # http://localhost:3000
```

Or with Docker: `docker build -t sales-forecast . && docker run -p 3000:3000 sales-forecast`

Optional env: `PORT`, `HOST`, `LOG_LEVEL`, `FORECAST_HORIZON`, `FORECAST_RECENT_WEEKS`, `FORECAST_DECAY`.

## API

### `POST /predict`

```json
{
  "data": [{ "timestamp": "2018-09-24T00:00:00.000Z", "value": 43 }],
  "params": [{ "name": "horizon", "value": 10 }]
}
```

Returns `{ "data": [...] }`: model values for the history, followed by the forecast.

| Param | Default | Range |
| --- | ---: | --- |
| `horizon` | 10 | 1–52 |
| `recentWeeks` | 4 | 0–12 |
| `decay` | 0.9 | 0–1 |

### `GET /prediction`

Returns the last prediction with its `params` and `timestamp`, or `404` if there is none yet.

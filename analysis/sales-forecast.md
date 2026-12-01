# Weekly sales forecast

Forecast weekly sales (pieces) 10 weeks ahead.

## 1. Data

<details>
<summary>Code</summary>

```python
import json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

with open("../data/weekly-sales.json") as f:
    raw = json.load(f)

sales = pd.DataFrame(raw)
sales["timestamp"] = pd.to_datetime(sales["timestamp"]).dt.tz_localize(None)
sales = sales.set_index("timestamp")["value"]

print(f"{len(sales)} weeks, {sales.index[0].date()} to {sales.index[-1].date()}")
sales.head()
```

</details>

```text
144 weeks, 2018-09-24 to 2021-06-21
```

```text
timestamp
2018-09-24     43
2018-10-01    134
2018-10-08    324
2018-10-15    251
2018-10-22    532
Name: value, dtype: int64
```

## 2. Analysis

<details>
<summary>Code</summary>

```python
fig, ax = plt.subplots(figsize=(20, 5))
ax.plot(sales.index, sales.values)
ax.xaxis.set_major_locator(mdates.MonthLocator())
ax.xaxis.set_major_formatter(lambda x, _: mdates.num2date(x).strftime("%b\n%Y" if mdates.num2date(x).month == 1 else "%b"))
ax.grid(alpha=0.3)
ax.margins(x=0.01)
ax.set_title("Weekly sales")
ax.set_ylabel("pieces")
plt.show()
```

</details>

![](images/figure-01.png)

**Finding:** Growth, drops around Christmas and a dip in spring 2020.

### Christmas

Normal week = median of the weeks 3 and 2 before and 2 and 3 after the Christmas week.

<details>
<summary>Code</summary>

```python
fig, axes = plt.subplots(1, 3, figsize=(15, 4), sharey=True)
for ax, year in zip(axes, [2018, 2019, 2020]):
    christmas = pd.Timestamp(f"{year}-12-24")
    week = sales.index.get_loc(sales.index.asof(christmas))
    weeks = sales.iloc[week - 3:week + 4]
    normal = weeks.iloc[[0, 1, 5, 6]].median()
    share = weeks / normal * 100
    colors = ["#ec4647" if i in (3, 4) else "#c4c4c4" for i in range(len(weeks))]
    bars = ax.bar(weeks.index.strftime("%d %b"), share, color=colors)
    ax.bar_label(bars, labels=[f"{s:.0f} %" if i in (3, 4) else "" for i, s in enumerate(share)], color="#191919")
    ax.axhline(100, color="#666666", linestyle="--", linewidth=1)
    ax.set_title(f"{year}: 24 Dec is {christmas:%A}")
    ax.tick_params(axis="x", rotation=45)
    ax.spines[["top", "right"]].set_visible(False)
axes[0].set_ylabel("% of a normal week")
axes[0].yaxis.set_major_formatter(lambda y, _: f"{y:.0f} %")
fig.suptitle("Christmas weeks (red) vs the weeks around them, labelled by the Monday the week starts")
fig.tight_layout()
plt.show()
```

</details>

![](images/figure-02.png)

**Finding:** Christmas weeks drop almost to zero (offices are empty). Dates are known in advance, so this can be predicted.

### COVID lockdown

<details>
<summary>Code</summary>

```python
spring = sales["2020-02-24":"2020-07-06"] / sales.loc["2020-03-09"].item() - 1
lowest = spring.idxmin()

fig, ax = plt.subplots(figsize=(12, 4))
ax.bar(spring.index, spring * 100, width=5, color=np.where(spring < 0, "#ec4647", "#257de0"))
ax.axhline(0, color="#666666", linewidth=1)
ax.axvspan(pd.Timestamp("2020-03-12"), pd.Timestamp("2020-05-17"), color="#efefef", zorder=0)
ax.text(pd.Timestamp("2020-04-14"), 14, "state of emergency", ha="center", color="#666666")
for day, label, y in [("2020-05-11", "shops open", -64), ("2020-05-25", "restaurants open", -76)]:
    day = pd.Timestamp(day) - pd.Timedelta(days=3.5)
    ax.axvline(day, color="#666666", linestyle="--", linewidth=1)
    ax.text(day, y, f" {label}", color="#666666")
ax.annotate(f"{spring[lowest]:+.0%}", (lowest, spring[lowest] * 100), xytext=(0, -14),
            textcoords="offset points", ha="center", color="#191919")
ax.annotate("9 Mar = 0", (pd.Timestamp("2020-03-09"), 0), xytext=(0, 6),
            textcoords="offset points", ha="center", color="#666666")
ax.set_ylim(-80, 20)
ax.xaxis.set_major_formatter(mdates.DateFormatter("%d %b"))
ax.yaxis.set_major_formatter(lambda y, _: f"{y:+.0f} %")
ax.grid(axis="y", alpha=0.3)
ax.spines[["top", "right"]].set_visible(False)
ax.set_title("Change vs the week of 9 March 2020: down 68 % in April, back by mid-June")
plt.show()
```

</details>

![](images/figure-03.png)

**Finding:** The lockdown was a one-off event, not a yearly pattern. Sales returned to the March level by mid-June as restrictions were lifted, but lost about three months of growth. No method could predict it, so forecasts made around it are wrong for every method. Methods are therefore also compared only on forecasts made after the lockdown (from July 2020).

### Growth

<details>
<summary>Code</summary>

```python
yearly = sales.groupby(sales.index.year.rename("year")).agg(weeks="count", median="median").astype(int)
yearly["growth"] = yearly["median"].pct_change().map(lambda g: "" if pd.isna(g) else f"{g:+.0%}")
yearly
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>weeks</th>
      <th>median</th>
      <th>growth</th>
    </tr>
    <tr>
      <th>year</th>
      <th></th>
      <th></th>
      <th></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>2018</th>
      <td>15</td>
      <td>599</td>
      <td></td>
    </tr>
    <tr>
      <th>2019</th>
      <td>52</td>
      <td>3238</td>
      <td>+441%</td>
    </tr>
    <tr>
      <th>2020</th>
      <td>52</td>
      <td>9418</td>
      <td>+191%</td>
    </tr>
    <tr>
      <th>2021</th>
      <td>25</td>
      <td>13384</td>
      <td>+42%</td>
    </tr>
  </tbody>
</table>

**Finding:** Sales grow by thousands of pieces every year. The % growth falls because the base is larger, and 2021 is only a half-year. No sign of saturation: the company's filed revenue grew by a larger amount every year from 2019 to 2021.

### Public holidays

Czech public holidays, Good Friday, Easter Monday and 27–31 Dec (offices are mostly closed between Christmas and New Year).

Normal weeks = median of the full weeks (5 working days) among the 4 weeks before and 4 weeks after.

<details>
<summary>Code</summary>

```python
from dateutil.easter import easter

HOLIDAYS = {(1, 1), (5, 1), (5, 8), (7, 5), (7, 6), (9, 28), (10, 28), (11, 17), (12, 24), (12, 25), (12, 26)}
YEAR_END = {(12, day) for day in range(27, 32)}


def is_day_off(day):
    if (day.month, day.day) in HOLIDAYS | YEAR_END:
        return True
    return (day.date() - easter(day.year)).days in (-2, 1)


def working_days(week_start, start_offset=0):
    days = [week_start + pd.Timedelta(days=start_offset + i) for i in range(7)]
    return sum(day.weekday() < 5 and not is_day_off(day) for day in days)
```

</details>

<details>
<summary>Code</summary>

```python
lockdown = (sales.index >= "2020-03-09") & (sales.index <= "2020-06-29")


def vs_normal_weeks(start_offset):
    """Each week's sales relative to the median of nearby full weeks (first 8 weeks and lockdown left out)."""
    days = np.array([working_days(week, start_offset) for week in sales.index])
    rows = []
    for i in range(8, len(sales)):
        nearby = [j for j in range(i - 4, i + 5) if j != i and 0 <= j < len(sales) and days[j] == 5 and not lockdown[j]]
        if not lockdown[i] and len(nearby) >= 3:
            rows.append((days[i], sales.iloc[i] / sales.iloc[nearby].median()))
    return pd.DataFrame(rows, columns=["working days", "vs normal"])


tuesday = vs_normal_weeks(1)
jitter = np.random.default_rng(0).uniform(-0.12, 0.12, len(tuesday))

fig, ax = plt.subplots(figsize=(10, 4.5))
ax.scatter(tuesday["working days"] + jitter, tuesday["vs normal"] * 100, s=30, color="#257de0", alpha=0.7)
ax.plot([0, 5], [0, 100], color="#666666", linestyle="--", linewidth=1)
ax.text(1.2, 32, "each day off = −20 %", color="#666666", rotation=19)
ax.set_xlabel("working days in the week (Tuesday to Monday)")
ax.set_ylabel("sales vs normal weeks")
ax.yaxis.set_major_formatter(lambda y, _: f"{y:.0f} %")
ax.set_title("Fewer working days, lower sales")
ax.spines[["top", "right"]].set_visible(False)
ax.grid(axis="y", alpha=0.3)
plt.show()
```

</details>

![](images/figure-04.png)

**Finding:** Each day off costs about 20 % of the week's sales, Easter and Christmas even more. Holidays are known in advance, so the model should count working days.

Normal weeks = median of the 8 surrounding weeks: 4 before the week before the holiday and 4 after the holiday week.

<details>
<summary>Code</summary>

```python
monday_holidays = ["2019-10-28", "2020-07-06", "2020-09-28"]
rows = {}
for day in monday_holidays:
    i = sales.index.get_loc(pd.Timestamp(day))
    normal = sales.iloc[[j for j in range(i - 5, i + 5) if j not in (i - 1, i)]].median()
    rows[pd.Timestamp(day).strftime("%d %b %Y")] = [sales.iloc[i - 1] / normal * 100, sales.iloc[i] / normal * 100]
monday = pd.DataFrame(rows, index=["week before", "week with the holiday"]).T

fig, ax = plt.subplots(figsize=(9, 4.5))
x = np.arange(len(monday))
for k, (column, color) in enumerate([("week before", "#ec4647"), ("week with the holiday", "#c4c4c4")]):
    bars = ax.bar(x + (k - 0.5) * 0.38, monday[column], width=0.36, color=color, label=column)
    ax.bar_label(bars, labels=[f"{v:.0f} %" for v in monday[column]], color="#191919")
ax.axhline(100, color="#666666", linestyle="--", linewidth=1)
ax.set_xticks(x, [f"Monday {d}" for d in monday.index])
ax.set_ylabel("sales vs normal weeks")
ax.yaxis.set_major_formatter(lambda y, _: f"{y:.0f} %")
ax.set_ylim(0, 130)
ax.legend(frameon=False, loc="upper left", ncols=2)
ax.set_title("A holiday on Monday lowers the week before it")
ax.spines[["top", "right"]].set_visible(False)
ax.grid(axis="y", alpha=0.3)
plt.show()
```

</details>

![](images/figure-05.png)

**Finding:** A holiday on Monday lowers the week *before* it, so a week in the data most likely runs Tuesday to Monday.

### Limits of the data

**Finding:** Only 2.7 years of data, one of them disrupted by COVID. Two summers are not enough to learn yearly seasonality reliably, so the models use the calendar instead.

## 3. Evaluation

Rolling-origin backtest: pretend to be at a week in the past, forecast the next 10 weeks using only the data known at that time, then compare with what really happened. Move one week forward and repeat.

- The first forecast is made at week 52 (one year of history), the last at week 134 (the last week with 10 known weeks after it). That is 83 forecasts × 10 weeks.
- The history grows with every step: the first forecast sees 52 weeks, the last one 134. The final forecast in section 8 uses all 144 weeks.
- Every method goes through exactly the same test.

COVID: forecasts made just before and during the lockdown are wrong for every method, because nobody could predict it. So every method gets two scores: **all** forecasts, and only forecasts made **after the lockdown** (from 6 July 2020), which no longer predict any lockdown week. The lockdown weeks stay in the history.

**Metric: WAPE** = sum of absolute errors / sum of actual sales, i.e. "wrong by X % of the sold volume".

Example:

| week | actual | forecast | absolute error |
| --- | ---: | ---: | ---: |
| 1 | 10,000 | 9,000 | 1,000 |
| 2 | 12,000 | 13,000 | 1,000 |
| 3 (Christmas) | 100 | 1,100 | 1,000 |
| **total** | **22,100** | | **3,000** |

WAPE = 3,000 / 22,100 = **13.6 %**.

Why not MAPE (average % error per week): in a Christmas week with 76 sold pieces, a miss of a few thousand pieces is thousands of percent, and that one week outweighs everything else. WAPE weighs errors by volume, so a miss of 1,000 pieces counts the same in any week, which also makes sense for the business. In the example above, MAPE would be (10 % + 8.3 % + 1,000 %) / 3 ≈ **339 %**, driven almost entirely by the Christmas week.

<details>
<summary>Code</summary>

```python
HORIZON = 10  # forecast 10 weeks ahead
FIRST_ORIGIN = 52  # first forecast after one year of history
AFTER_LOCKDOWN = sales.index.get_loc(pd.Timestamp("2020-07-06"))  # forecasts from here on count as "after lockdown"


def backtest(method):
    actuals, forecasts, origins = [], [], []
    for origin in range(FIRST_ORIGIN, len(sales) - HORIZON + 1):
        history = sales.iloc[:origin]
        actuals.append(sales.iloc[origin:origin + HORIZON].to_numpy())
        forecasts.append(method(history, HORIZON))
        origins.append(np.full(HORIZON, origin))
    return np.concatenate(actuals), np.concatenate(forecasts), np.concatenate(origins)


def wape(actual, forecast):
    return np.abs(forecast - actual).sum() / actual.sum()


results = {}


def evaluate(name, method):
    actual, forecast, origin = backtest(method)
    after = origin >= AFTER_LOCKDOWN
    results[name] = {"all": wape(actual, forecast), "after lockdown": wape(actual[after], forecast[after])}
    return pd.DataFrame(results).T.sort_values("all").map("{:.1%}".format)
```

</details>

## 4. Methods

### Naive

Repeat the last week.

<details>
<summary>Code</summary>

```python
def naive(history, horizon):
    return np.repeat(history.iloc[-1], horizon)


evaluate("naive (last week)", naive)
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
  </tbody>
</table>

### Moving average

Average of the last 4 weeks.

<details>
<summary>Code</summary>

```python
def moving_average(history, horizon):
    return np.repeat(history.iloc[-4:].mean(), horizon)


evaluate("moving average (4 weeks)", moving_average)
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
  </tbody>
</table>

### Seasonal naive

Same weeks one year ago.

<details>
<summary>Code</summary>

```python
def seasonal_naive(history, horizon):
    return history.iloc[-52:-52 + horizon].to_numpy()


evaluate("seasonal naive (last year)", seasonal_naive)
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

**Finding:** All three methods copy the past and ignore growth. The further back they look, the worse they are, and a copy of last year fails completely because sales grow 2–3× a year.

### Linear trend

So the forecast has to follow the growth. The simplest way: fit a straight line through the whole history and extend it 10 weeks ahead (time in weeks, so skipped weeks keep their place).

<details>
<summary>Code</summary>

```python
def weeks_since_start(index):
    return ((index - index[0]).days / 7).to_numpy()


def linear_trend(history, horizon):
    x = weeks_since_start(history.index)
    slope, intercept = np.polyfit(x, history.to_numpy(), 1)
    future = x[-1] + np.arange(1, horizon + 1)
    return intercept + slope * future


evaluate("linear trend", linear_trend)
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>linear trend</th>
      <td>18.9%</td>
      <td>14.8%</td>
    </tr>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

<details>
<summary>Code</summary>

```python
x = weeks_since_start(sales.index)
slope, intercept = np.polyfit(x, sales.to_numpy(), 1)
future = pd.date_range(sales.index[-1] + pd.Timedelta(weeks=1), periods=HORIZON, freq="7D")

fig, ax = plt.subplots(figsize=(20, 5))
ax.plot(sales.index, sales.values, color="#257de0", label="actual sales")
ax.plot(sales.index, intercept + slope * x, color="#191919", linewidth=1.5, label=f"linear trend (+{slope:.0f} pieces a week)")
ax.plot(future, intercept + slope * (x[-1] + np.arange(1, HORIZON + 1)), color="#191919", linewidth=1.5, linestyle="--", label="next 10 weeks")
ax.xaxis.set_major_locator(mdates.MonthLocator())
ax.xaxis.set_major_formatter(lambda v, _: mdates.num2date(v).strftime("%b\n%Y" if mdates.num2date(v).month == 1 else "%b"))
ax.grid(alpha=0.3)
ax.margins(x=0.01)
ax.legend(frameon=False, loc="upper left")
ax.set_ylabel("pieces")
ax.set_title("A straight line follows the growth, but not the holidays or the lockdown")
plt.show()
```

</details>

![](images/figure-06.png)

**Finding:** The linear trend is the first method that follows the growth, and the best simple method. But it ignores the calendar: holiday weeks get the same forecast as normal weeks.

## 5. Adding the calendar

The linear trend doesn't know that a holiday week has fewer working days. The calendar is added in three steps, so it works with any method:

1. Turn the history into "full weeks": divide each week by its share of working days (Tuesday to Monday). A week with 4 working days and 8,000 sold pieces becomes 8,000 / 0.8 = 10,000.
2. Forecast these full weeks with the method.
3. Multiply the forecast by the share of working days of each future week.

Weeks with fewer than 3 working days are left out of the history. Dividing by a small number breaks them: the week of 28 Dec 2020 had 1 working day and 3,854 sold pieces, which would become 19,270, far above the ~12,000 of a normal week (hospitals and factories keep buying between the holidays). A week with 0 working days can't be divided at all. This leaves out only 4 Christmas weeks.

<details>
<summary>Code</summary>

```python
def future_weeks(history, horizon):
    return pd.date_range(history.index[-1] + pd.Timedelta(weeks=1), periods=horizon, freq="7D")


def day_share(weeks, start_offset=1):
    return np.array([working_days(week, start_offset) / 5 for week in weeks])


def per_working_day(method, start_offset=1):
    def forecast(history, horizon):
        share = day_share(history.index, start_offset)
        typical = share >= 0.6
        per_day = history[typical] / share[typical]
        skipped = (history.index[-1] - per_day.index[-1]).days // 7  # last weeks left out (Christmas)
        return method(per_day, horizon + skipped)[skipped:] * day_share(future_weeks(history, horizon), start_offset)
    return forecast


evaluate("naive / working day", per_working_day(naive))
evaluate("moving average / working day", per_working_day(moving_average))
evaluate("linear trend / working day", per_working_day(linear_trend))
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>linear trend / working day</th>
      <td>14.0%</td>
      <td>10.5%</td>
    </tr>
    <tr>
      <th>moving average / working day</th>
      <td>15.5%</td>
      <td>9.0%</td>
    </tr>
    <tr>
      <th>naive / working day</th>
      <td>15.5%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>linear trend</th>
      <td>18.9%</td>
      <td>14.8%</td>
    </tr>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

**Finding:** The calendar improves every method by 5–8 points, more than switching from one method to another.

## 6. Library models

Two standard models from statsmodels, both per working day:

- **Holt's exponential smoothing** keeps a level (where sales are now) and a trend (growth per week) and updates both every week, recent weeks weigh more. Forecast = level + trend × weeks ahead.
- **ARIMA** models the week-to-week changes of sales and how they depend on previous changes and errors. The order is picked by AIC out of 9 variants.
- **Prophet** (Meta) fits a trend that can bend at many points, plus yearly seasonality when there are 2+ years of data.

<details>
<summary>Code</summary>

```python
import logging
import warnings

for name in ("cmdstanpy", "prophet.plot"):
    logging.getLogger(name).disabled = True

from prophet import Prophet
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.holtwinters import ExponentialSmoothing

warnings.filterwarnings("ignore")


def holt(history, horizon):
    fit = ExponentialSmoothing(history.to_numpy(), trend="add").fit()
    return fit.forecast(horizon)


def arima(history, horizon):
    fits = [ARIMA(history.to_numpy(), order=(p, 1, q), trend="t").fit() for p in range(3) for q in range(3)]
    return min(fits, key=lambda fit: fit.aic).forecast(horizon)


def prophet(history, horizon):
    model = Prophet(uncertainty_samples=0).fit(pd.DataFrame({"ds": history.index, "y": history.to_numpy()}))
    return model.predict(pd.DataFrame({"ds": future_weeks(history, horizon)}))["yhat"].to_numpy()


evaluate("Holt / working day", per_working_day(holt))
evaluate("ARIMA / working day", per_working_day(arima))
evaluate("Prophet / working day", per_working_day(prophet))
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>linear trend / working day</th>
      <td>14.0%</td>
      <td>10.5%</td>
    </tr>
    <tr>
      <th>ARIMA / working day</th>
      <td>14.0%</td>
      <td>9.6%</td>
    </tr>
    <tr>
      <th>Prophet / working day</th>
      <td>14.5%</td>
      <td>11.2%</td>
    </tr>
    <tr>
      <th>Holt / working day</th>
      <td>14.6%</td>
      <td>9.1%</td>
    </tr>
    <tr>
      <th>moving average / working day</th>
      <td>15.5%</td>
      <td>9.0%</td>
    </tr>
    <tr>
      <th>naive / working day</th>
      <td>15.5%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>linear trend</th>
      <td>18.9%</td>
      <td>14.8%</td>
    </tr>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

**Finding:** None of the library models beats the plain linear trend on all data. Holt and ARIMA follow the recent level, so they win after the lockdown; Prophet doesn't (11.2 %). The linear trend gets the slope right but its level lags behind.

## 7. Final model: trend + recent level

Combine both: a straight line per working day for the growth, shifted by the average gap of the last 4 weeks. The gap fades by 10 % with every week ahead, so the far future follows the trend.

<details>
<summary>Code</summary>

```python
def trend_recent_level(history, horizon, recent_weeks=4, decay=0.9):
    x = weeks_since_start(history.index)
    slope, intercept = np.polyfit(x, history.to_numpy(), 1)
    gap = (history.to_numpy() - (intercept + slope * x))[-recent_weeks:].mean()
    steps = np.arange(1, horizon + 1)
    return intercept + slope * (x[-1] + steps) + gap * decay ** steps


evaluate("trend + recent level / working day", per_working_day(trend_recent_level))
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>trend + recent level / working day</th>
      <td>13.4%</td>
      <td>8.4%</td>
    </tr>
    <tr>
      <th>linear trend / working day</th>
      <td>14.0%</td>
      <td>10.5%</td>
    </tr>
    <tr>
      <th>ARIMA / working day</th>
      <td>14.0%</td>
      <td>9.6%</td>
    </tr>
    <tr>
      <th>Prophet / working day</th>
      <td>14.5%</td>
      <td>11.2%</td>
    </tr>
    <tr>
      <th>Holt / working day</th>
      <td>14.6%</td>
      <td>9.1%</td>
    </tr>
    <tr>
      <th>moving average / working day</th>
      <td>15.5%</td>
      <td>9.0%</td>
    </tr>
    <tr>
      <th>naive / working day</th>
      <td>15.5%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>linear trend</th>
      <td>18.9%</td>
      <td>14.8%</td>
    </tr>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

Same model with weeks running Monday to Sunday, to check the finding from the analysis:

<details>
<summary>Code</summary>

```python
evaluate("trend + recent level / working day (Mon–Sun)", per_working_day(trend_recent_level, start_offset=0))
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>trend + recent level / working day</th>
      <td>13.4%</td>
      <td>8.4%</td>
    </tr>
    <tr>
      <th>linear trend / working day</th>
      <td>14.0%</td>
      <td>10.5%</td>
    </tr>
    <tr>
      <th>ARIMA / working day</th>
      <td>14.0%</td>
      <td>9.6%</td>
    </tr>
    <tr>
      <th>trend + recent level / working day (Mon–Sun)</th>
      <td>14.2%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>Prophet / working day</th>
      <td>14.5%</td>
      <td>11.2%</td>
    </tr>
    <tr>
      <th>Holt / working day</th>
      <td>14.6%</td>
      <td>9.1%</td>
    </tr>
    <tr>
      <th>moving average / working day</th>
      <td>15.5%</td>
      <td>9.0%</td>
    </tr>
    <tr>
      <th>naive / working day</th>
      <td>15.5%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>linear trend</th>
      <td>18.9%</td>
      <td>14.8%</td>
    </tr>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

Same model with the lockdown weeks (9 Mar – 29 Jun 2020) removed from the history it learns from:

<details>
<summary>Code</summary>

```python
def without_lockdown(method):
    def forecast(history, horizon):
        kept = history[(history.index < "2020-03-09") | (history.index > "2020-06-29")]
        return method(kept, horizon)
    return forecast


evaluate("trend + recent level / working day (lockdown removed)", without_lockdown(per_working_day(trend_recent_level)))
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>trend + recent level / working day</th>
      <td>13.4%</td>
      <td>8.4%</td>
    </tr>
    <tr>
      <th>linear trend / working day</th>
      <td>14.0%</td>
      <td>10.5%</td>
    </tr>
    <tr>
      <th>ARIMA / working day</th>
      <td>14.0%</td>
      <td>9.6%</td>
    </tr>
    <tr>
      <th>trend + recent level / working day (Mon–Sun)</th>
      <td>14.2%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>Prophet / working day</th>
      <td>14.5%</td>
      <td>11.2%</td>
    </tr>
    <tr>
      <th>Holt / working day</th>
      <td>14.6%</td>
      <td>9.1%</td>
    </tr>
    <tr>
      <th>trend + recent level / working day (lockdown removed)</th>
      <td>14.7%</td>
      <td>9.2%</td>
    </tr>
    <tr>
      <th>moving average / working day</th>
      <td>15.5%</td>
      <td>9.0%</td>
    </tr>
    <tr>
      <th>naive / working day</th>
      <td>15.5%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>linear trend</th>
      <td>18.9%</td>
      <td>14.8%</td>
    </tr>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

Same model with a more flexible trend, fitted only on the last 26 weeks:

<details>
<summary>Code</summary>

```python
evaluate("trend + recent level / working day (last 26 weeks)",
         per_working_day(lambda history, horizon: trend_recent_level(history.iloc[-26:], horizon)))
```

</details>

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>all</th>
      <th>after lockdown</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>trend + recent level / working day</th>
      <td>13.4%</td>
      <td>8.4%</td>
    </tr>
    <tr>
      <th>linear trend / working day</th>
      <td>14.0%</td>
      <td>10.5%</td>
    </tr>
    <tr>
      <th>ARIMA / working day</th>
      <td>14.0%</td>
      <td>9.6%</td>
    </tr>
    <tr>
      <th>trend + recent level / working day (Mon–Sun)</th>
      <td>14.2%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>Prophet / working day</th>
      <td>14.5%</td>
      <td>11.2%</td>
    </tr>
    <tr>
      <th>Holt / working day</th>
      <td>14.6%</td>
      <td>9.1%</td>
    </tr>
    <tr>
      <th>trend + recent level / working day (lockdown removed)</th>
      <td>14.7%</td>
      <td>9.2%</td>
    </tr>
    <tr>
      <th>moving average / working day</th>
      <td>15.5%</td>
      <td>9.0%</td>
    </tr>
    <tr>
      <th>naive / working day</th>
      <td>15.5%</td>
      <td>9.8%</td>
    </tr>
    <tr>
      <th>trend + recent level / working day (last 26 weeks)</th>
      <td>16.1%</td>
      <td>11.2%</td>
    </tr>
    <tr>
      <th>linear trend</th>
      <td>18.9%</td>
      <td>14.8%</td>
    </tr>
    <tr>
      <th>moving average (4 weeks)</th>
      <td>22.8%</td>
      <td>16.3%</td>
    </tr>
    <tr>
      <th>naive (last week)</th>
      <td>23.1%</td>
      <td>17.8%</td>
    </tr>
    <tr>
      <th>seasonal naive (last year)</th>
      <td>60.1%</td>
      <td>55.2%</td>
    </tr>
  </tbody>
</table>

<details>
<summary>Code</summary>

```python
board = pd.DataFrame(results).T.drop(index=["trend + recent level / working day (Mon–Sun)", "trend + recent level / working day (lockdown removed)",
                                                        "trend + recent level / working day (last 26 weeks)"]).sort_values("all", ascending=False)
final = "trend + recent level / working day"

fig, ax = plt.subplots(figsize=(10, 5.5))
y = np.arange(len(board))
for k, (column, label) in enumerate([("all", "all forecasts"), ("after lockdown", "after lockdown")]):
    colors = ["#257de0" if name == final else "#c4c4c4" for name in board.index] if k == 0 else \
             ["#9cc4f0" if name == final else "#e4e4e4" for name in board.index]
    bars = ax.barh(y + (0.5 - k) * 0.4, board[column] * 100, height=0.38, color=colors, label=label)
    ax.bar_label(bars, labels=[f"{v:.1%}" for v in board[column]], padding=3, color="#191919", fontsize=9)
ax.set_yticks(y, board.index)
ax.set_xlabel("WAPE (lower is better)")
ax.xaxis.set_major_formatter(lambda v, _: f"{v:.0f} %")
ax.set_xlim(0, 70)
ax.legend(frameon=False, loc="upper right")
ax.set_title("The calendar matters more than the method; trend + recent level is best")
ax.spines[["top", "right"]].set_visible(False)
plt.show()
```

</details>

![](images/figure-07.png)

**Finding:** Trend + recent level per working day is the best on all data and after the lockdown. Weeks running Tuesday to Monday give a clearly better forecast than Monday to Sunday, which confirms the analysis. Removing the lockdown weeks from the history makes the forecast worse (14.7 % / 9.2 %): forecasts made during and right after the lockdown then don't know that sales are down. The data is real, so it stays in. A more flexible trend (last 26 weeks only) is worse too: on 2.7 years of data, the long-term line is the most reliable part.

### Error over time

Error of each forecast (its 10 weeks), by the week it was made. A forecast made in early March 2020 covers March to May, so it shows up before the lockdown. Each forecast has more history than the one before. Smoothed over 4 forecasts.

<details>
<summary>Code</summary>

```python
def error_by_origin(method):
    actual, forecast, origin = backtest(method)
    errors = pd.DataFrame({"error": np.abs(forecast - actual), "actual": actual, "origin": origin}).groupby("origin").sum()
    wape_per_forecast = errors["error"] / errors["actual"] * 100
    wape_per_forecast.index = sales.index[wape_per_forecast.index]
    return wape_per_forecast.rolling(4, center=True, min_periods=1).mean()


fig, ax = plt.subplots(figsize=(14, 4.5))
ax.axvspan(pd.Timestamp("2020-03-09") - pd.Timedelta(weeks=HORIZON - 1), pd.Timestamp("2020-06-29"), color="#efefef", zorder=0)
ax.text(pd.Timestamp("2020-04-06"), 3, "forecasts that cover lockdown weeks", ha="center", color="#666666")
for name, method, color in [("naive (last week)", naive, "#c4c4c4"),
                            ("linear trend / working day", per_working_day(linear_trend), "#257de0"),
                            ("trend + recent level / working day", per_working_day(trend_recent_level), "#f47230")]:
    ax.plot(error_by_origin(method), color=color, linewidth=2, label=name)
ax.set_xlabel("week the forecast was made (it covers the next 10 weeks)")
ax.set_ylabel("WAPE of the forecast")
ax.yaxis.set_major_formatter(lambda y, _: f"{y:.0f} %")
ax.set_ylim(bottom=0)
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=2))
ax.xaxis.set_major_formatter(mdates.DateFormatter("%b %Y"))
ax.legend(frameon=False, loc="upper right")
ax.set_title("Forecasts that run into the lockdown fail; errors fall as the history grows")
ax.spines[["top", "right"]].set_visible(False)
ax.grid(axis="y", alpha=0.3)
plt.show()
```

</details>

![](images/figure-08.png)

**Finding:** Forecasts whose 10 weeks run into the lockdown fail for every method, and the naive method also fails on forecasts that cover Christmas because it ignores the calendar. With more history both trend models get down to 5–9 %. Right after the lockdown (Jul–Sep 2020) the recent level makes the final model much better than the plain trend; in calm periods the two are about equal.

## 8. Forecast

The 80 % interval comes from the backtest: for every week ahead (1–10), the 10th and 90th percentile of actual / forecast over the forecasts made after the lockdown.

<details>
<summary>Code</summary>

```python
model = per_working_day(trend_recent_level)

actual, predicted, origin = backtest(model)
step = np.tile(np.arange(1, HORIZON + 1), len(actual) // HORIZON)
after = origin >= AFTER_LOCKDOWN
ratio = pd.Series(actual[after] / predicted[after], index=step[after])
bounds = ratio.groupby(level=0).quantile([0.1, 0.9]).unstack()

future = future_weeks(sales, HORIZON)
point = model(sales, HORIZON)
forecast = pd.DataFrame({"forecast": point, "low (80 %)": point * bounds[0.1].to_numpy(),
                         "high (80 %)": point * bounds[0.9].to_numpy()}, index=future.rename("week")).round().astype(int)

fig, ax = plt.subplots(figsize=(20, 5))
ax.plot(sales.index, sales.values, color="#257de0", label="actual sales")
joined = pd.concat([sales.iloc[-1:], forecast["forecast"]])
ax.fill_between(forecast.index, forecast["low (80 %)"], forecast["high (80 %)"], color="#f47230", alpha=0.2, linewidth=0, label="80 % interval")
ax.plot(joined.index, joined.values, color="#f47230", marker="o", markersize=4, markevery=range(1, len(joined)), label="forecast")
ax.xaxis.set_major_locator(mdates.MonthLocator())
ax.xaxis.set_major_formatter(lambda x, _: mdates.num2date(x).strftime("%b\n%Y" if mdates.num2date(x).month == 1 else "%b"))
ax.grid(alpha=0.3)
ax.margins(x=0.01)
ax.legend(frameon=False, loc="upper left")
ax.set_ylabel("pieces")
ax.set_title("Next 10 weeks: growth continues, the 5–6 July holidays lower the first two weeks")
plt.show()

forecast
```

</details>

![](images/figure-09.png)

<table>
  <thead>
    <tr style="text-align: right;">
      <th></th>
      <th>forecast</th>
      <th>low (80 %)</th>
      <th>high (80 %)</th>
    </tr>
    <tr>
      <th>week</th>
      <th></th>
      <th></th>
      <th></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>2021-06-28</th>
      <td>12701</td>
      <td>11285</td>
      <td>14072</td>
    </tr>
    <tr>
      <th>2021-07-05</th>
      <td>12723</td>
      <td>11136</td>
      <td>14640</td>
    </tr>
    <tr>
      <th>2021-07-12</th>
      <td>15941</td>
      <td>14244</td>
      <td>18497</td>
    </tr>
    <tr>
      <th>2021-07-19</th>
      <td>15985</td>
      <td>14276</td>
      <td>18597</td>
    </tr>
    <tr>
      <th>2021-07-26</th>
      <td>16035</td>
      <td>14668</td>
      <td>19081</td>
    </tr>
    <tr>
      <th>2021-08-02</th>
      <td>16091</td>
      <td>14427</td>
      <td>19870</td>
    </tr>
    <tr>
      <th>2021-08-09</th>
      <td>16153</td>
      <td>14545</td>
      <td>19498</td>
    </tr>
    <tr>
      <th>2021-08-16</th>
      <td>16219</td>
      <td>14677</td>
      <td>19942</td>
    </tr>
    <tr>
      <th>2021-08-23</th>
      <td>16290</td>
      <td>14848</td>
      <td>20618</td>
    </tr>
    <tr>
      <th>2021-08-30</th>
      <td>16365</td>
      <td>14911</td>
      <td>21312</td>
    </tr>
  </tbody>
</table>

**Finding:** The interval is wider above the forecast than below: after the lockdown, sales beat the forecast about as often as they fell short, but when they beat it, it was by more. On average the forecast is about right (1 % too low after the lockdown).

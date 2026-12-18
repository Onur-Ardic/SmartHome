"""Monthly decision support. Never fill missing months or train across homes."""
from datetime import date

import numpy as np
import pandas as pd

UNITS = {'electricity': 'kWh', 'gas': 'm³', 'water': 'm³'}
TIPS = {
    'electricity': 'Bekleme modundaki cihazları ve yoğun çalışan elektrikli aletleri kontrol edin.',
    'gas': 'Termostat programını ve pencere yalıtımını kontrol edin.',
    'water': 'Musluk, rezervuar ve sayaçta kaçak olup olmadığını kontrol edin.',
}


def features(months, start):
    index = np.array([m.year * 12 + m.month for m in months])
    angle = index * 2 * np.pi / 12
    return np.column_stack((index - start, np.sin(angle), np.cos(angle)))


def high_usage_alert(quantities):
    y = np.asarray(quantities, dtype=float)
    if len(y) < 9 or y[-1] <= np.median(y[:-1]) * 1.25:
        return None
    # A constant baseline gives an isolation tree no possible splits.
    if np.ptp(y[:-1]) > 0:
        from sklearn.ensemble import IsolationForest
        detector = IsolationForest(n_estimators=64, random_state=42, contamination='auto')
        detector.fit(y[:-1, None])
        if detector.predict(y[-1:, None])[0] != -1:
            return None
    return 'Son tüketim, bu evin önceki dönemlerine göre olağan dışı yüksek.'


def forecast(history, months, y, target):
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.linear_model import LinearRegression
    from sklearn.metrics import mean_absolute_error

    start = months[0].year * 12 + months[0].month
    x = features(months, start)
    cut = len(y) - max(1, min(3, len(y) // 3))
    candidates = {
        'Linear Regression': LinearRegression(),
        'Random Forest': RandomForestRegressor(n_estimators=64, random_state=42),
    }
    errors = {}
    metrics = []
    for name, model in candidates.items():
        model.fit(x[:cut], y[:cut])
        predictions = np.maximum(0, model.predict(x[cut:]))
        errors[name] = float(mean_absolute_error(y[cut:], predictions))
        metrics.append({'model': name, 'mae': round(errors[name], 3), 'test_months': len(y) - cut})

    name = min(errors, key=errors.get)
    selected = candidates[name].fit(x, y)
    amount = max(0, float(selected.predict(features([target], start))[0]))
    priced = next((r for r in reversed(history) if r['quantity'] > 0 and r['bill'] is not None), None)
    return {
        'quantity': round(amount, 3),
        'bill': round(amount * priced['bill'] / priced['quantity'], 2) if priced else None,
        'rate_period': priced['period'] if priced else None,
        'model': name,
    }, metrics


def analyze(rows, today=None):
    target = pd.Period(today or date.today(), freq='M') + 1
    resources = []
    for kind, unit in UNITS.items():
        history = sorted((r for r in rows if r['kind'] == kind), key=lambda r: r['period'])
        resource = {
            'kind': kind, 'unit': unit, 'count': len(history), 'latest': None, 'previous': None,
            'change_pct': None, 'forecast': None, 'metrics': [], 'alert': None, 'tip': None,
        }
        resources.append(resource)
        if not history:
            continue

        months = pd.PeriodIndex([r['period'] for r in history], freq='M')
        y = np.array([r['quantity'] for r in history], dtype=float)
        resource['latest'] = history[-1]
        if len(y) > 1 and months[-1] - 1 == months[-2]:
            resource['previous'] = history[-2]
            if y[-2] > 0:
                resource['change_pct'] = round(float((y[-1] / y[-2] - 1) * 100), 1)
        resource['alert'] = high_usage_alert(y)
        if resource['alert'] or (resource['change_pct'] or 0) > 5:
            resource['tip'] = TIPS[kind]
        if len(y) >= 2:
            resource['forecast'], resource['metrics'] = forecast(history, months, y, target)

    bills = [r['forecast']['bill'] for r in resources if r['forecast'] and r['forecast']['bill'] is not None]
    return {'period': str(target), 'resources': resources,
            'estimated_total': round(sum(bills), 2) if len(bills) == len(UNITS) else None}

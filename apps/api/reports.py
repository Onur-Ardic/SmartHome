from decimal import Decimal


def billing_report(readings):
    """Aggregate recorded invoices only. Never add consumption in different units."""
    months = {}
    for r in readings:
        key = r['period'][:7]
        group = months.setdefault(key, {'period': key, 'amounts': {}, 'total': None, 'complete': False})
        if r['bill'] is not None:
            group['amounts'][r['kind']] = r['bill']
    for group in months.values():
        amounts = group['amounts']
        group['total'] = float(sum(Decimal(str(n)) for n in amounts.values())) if amounts else None
        group['complete'] = len(amounts) == 3
    return sorted(months.values(), key=lambda m: m['period'], reverse=True)


def compare(rows, kind, before, after):
    history = {r['period']: r for r in rows if r['kind'] == kind}
    first, second = history.get(before), history.get(after)
    delta = pct = bill_delta = None
    if first and second:
        delta = round(second['quantity'] - first['quantity'], 3)
        if first['quantity'] > 0:
            pct = round(100 * delta / first['quantity'], 1)
        if first['bill'] is not None and second['bill'] is not None:
            bill_delta = round(second['bill'] - first['bill'], 2)
    return {'first': first, 'second': second, 'quantity_delta': delta, 'percent': pct, 'bill_delta': bill_delta}

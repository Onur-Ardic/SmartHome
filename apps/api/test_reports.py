import unittest
from apps.api.reports import billing_report


class BillingTest(unittest.TestCase):

    def test_no_invoice_is_distinct_from_zero_and_partial(self):

        def row(month, kind, bill):
            return dict(period=f'2025-{month:02}-01', kind=kind, bill=bill)
        reports = billing_report([row(1, 'gas', None), row(2, 'water', 0), row(3, 'gas', 10.1), row(3, 'water', 20.2), row(3, 'electricity', 0.0)])
        self.assertEqual([r['total'] for r in reports], [30.3, 0, None])
        self.assertEqual([r['complete'] for r in reports], [True, False, False])

    def test_compare_zero_and_missing_bill(self):
        from apps.api.reports import compare
        rows = [dict(period=f'2025-{i:02}-01', kind='water', quantity=q, bill=b) for i, q, b in [(1, 0, None), (2, 10, 20)]]
        res = compare(rows, 'water', '2025-01-01', '2025-02-01')
        self.assertEqual(res['quantity_delta'], 10)
        self.assertIsNone(res['percent'])
        self.assertIsNone(res['bill_delta'])

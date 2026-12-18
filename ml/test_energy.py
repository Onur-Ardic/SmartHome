import unittest
from datetime import date
from ml.energy import analyze

class ModelTest(unittest.TestCase):
    def test_empty_and_partial(self):
        result=analyze([],date(2025,12,1)); self.assertEqual(result['period'],'2026-01'); self.assertIsNone(result['estimated_total'])
        self.assertTrue(all(r['forecast'] is None for r in result['resources']))
    def test_no_missing_month_imputation_and_real_tariff(self):
        rows=[dict(id=i,kind='gas',period=f'2025-{i:02}-01',quantity=10*i,bill=20*i) for i in [1,2,3,4,5,7]]
        r=analyze(rows,date(2025,7,1))['resources'][1]; self.assertIsNone(r['change_pct']); self.assertAlmostEqual(r['forecast']['bill'],160,places=1); self.assertEqual(len(r['metrics']),2)
    def test_sparse_periods_and_change(self):
        rows=[dict(id=i,kind='gas',period=f'2025-{i:02}-01',quantity=i*20,bill=None) for i in [1,3,4]]
        single=analyze(rows[:1])['resources'][1]; self.assertIsNone(single['forecast'])
        a=analyze(rows[:2])['resources'][1]; self.assertIsNone(a['previous']); self.assertIsNotNone(a['forecast']); self.assertEqual(a['metrics'][0]['test_months'],1)
        b=analyze(rows)['resources'][1]; self.assertEqual(b['change_pct'],33.3); self.assertTrue(b['tip'])
    def test_constant_baseline_rule(self):
        from ml.energy import high_usage_alert
        self.assertIsNone(high_usage_alert([10] * 7 + [100]))
        self.assertIsNone(high_usage_alert([10] * 9))
        self.assertTrue(high_usage_alert([10] * 8 + [100]))
    def test_spike_no_bill(self):
        rows=[dict(id=i,kind='water',period=f'2025-{i:02}-01',quantity=10 if i<9 else 100,bill=None) for i in range(1,10)]
        r=analyze(rows,date(2025,9,1))['resources'][2]; self.assertTrue(r['alert']); self.assertTrue(r['tip']); self.assertIsNone(r['forecast']['bill'])

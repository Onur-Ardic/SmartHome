"""Isolated ORM check; never connects to a configured service."""
import unittest
from datetime import date
from decimal import Decimal
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from apps.api.storage import Base, Home, Reading, User


class StorageTest(unittest.TestCase):

    def test_month_uniqueness_scoped_to_home_and_kind(self):
        engine = create_engine('sqlite://')
        Base.metadata.create_all(engine)
        with Session(engine) as db:
            u = User(email='a@example.org', name='A', password='irrelevant')
            db.add(u)
            db.flush()
            homes = [Home(user_id=u.id, name=n, city='İzmir', occupants=2) for n in ['A', 'B']]
            db.add_all(homes)
            db.flush()

            def row(h, k):
                return Reading(home_id=h.id, kind=k, period=date(2025, 1, 1), quantity=Decimal('2.315'), bill=None)
            records = [row(homes[0], 'gas'), row(homes[0], 'water'), row(homes[1], 'gas')]
            db.add_all(records)
            db.commit()
            self.assertEqual(records[0].quantity, Decimal('2.315'))
            self.assertIsNone(records[0].bill)
            db.add(row(homes[0], 'gas'))
            with self.assertRaises(IntegrityError):
                db.commit()

import os
from datetime import date
from decimal import Decimal
from sqlalchemy import Boolean, Date, ForeignKey, Numeric, String, UniqueConstraint, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

url = os.environ['DATABASE_URL']
engine = create_engine(url, pool_pre_ping=True, connect_args={'check_same_thread': False} if url.startswith('sqlite') else {})
Session = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = 'users'
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True)
    name: Mapped[str] = mapped_column(String(80))
    password: Mapped[str]
    alerts: Mapped[bool] = mapped_column(Boolean, default=True)


class Login(Base):
    __tablename__ = 'logins'
    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
    expires: Mapped[int]
    device: Mapped[str | None] = mapped_column(String(256), unique=True)


class Home(Base):
    __tablename__ = 'homes'
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
    name: Mapped[str] = mapped_column(String(80))
    city: Mapped[str] = mapped_column(String(80))
    occupants: Mapped[int]


class Reading(Base):
    __tablename__ = 'readings'
    __table_args__ = (UniqueConstraint('home_id', 'kind', 'period'),)
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey('homes.id'), index=True)
    kind: Mapped[str] = mapped_column(String(16))
    period: Mapped[date] = mapped_column(Date)
    quantity: Mapped[Decimal] = mapped_column(Numeric(14, 3))
    bill: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))

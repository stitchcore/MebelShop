
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime

from database import Base


# Таблица пользователей
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)

    comparisons = relationship("Comparison", back_populates="user")


# Таблица товаров
class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(100), nullable=False)
    brand = Column(String(100))
    price = Column(Float, nullable=False)

    width = Column(Integer)
    height = Column(Integer)
    depth = Column(Integer)

    description = Column(String(1000))
    image = Column(String(500))


# Таблица сравнений
class Comparison(Base):
    __tablename__ = "comparisons"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="comparisons")
    items = relationship(
        "ComparisonItem",
        back_populates="comparison",
        cascade="all, delete-orphan"
    )


# Таблица товаров в сравнении
class ComparisonItem(Base):
    __tablename__ = "comparison_items"

    id = Column(Integer, primary_key=True, index=True)
    comparison_id = Column(
        Integer,
        ForeignKey("comparisons.id"),
        nullable=False
    )
    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=False
    )

    comparison = relationship("Comparison", back_populates="items")
    product = relationship("Product")

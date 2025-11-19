from sqlalchemy import create_engine, Column, Integer, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import declarative_base, relationship, sessionmaker
from sqlalchemy.sql import func
import os
import json

DATABASE_URL = os.getenv("SQLALCHEMY_DATABASE_URI", "sqlite:///./data/lostfound.db")

engine = create_engine(DATABASE_URL, echo=False, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
Base = declarative_base()

class Item(Base):
    __tablename__ = "items"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    owner_name = Column(String(120), nullable=True)
    contact = Column(String(120), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    images = relationship("ItemImage", back_populates="item", cascade="all, delete-orphan")

class ItemImage(Base):
    __tablename__ = "item_images"
    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    file_path = Column(String(500), nullable=False)

    item = relationship("Item", back_populates="images")


class IndexJob(Base):
    """Simple retry queue for indexing items into FAISS."""
    __tablename__ = "index_jobs"
    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, nullable=False)
    status = Column(String(50), nullable=False, default="pending")
    attempts = Column(Integer, nullable=False, default=0)
    last_error = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

def init_db():
    Base.metadata.create_all(bind=engine)

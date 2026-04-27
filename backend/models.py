from sqlalchemy import Column, Integer, String, Float, Date
from database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(String, index=True, nullable=True)
    merchant = Column(String, index=True, nullable=True)
    amount = Column(Float, nullable=True)
    category = Column(String, index=True, nullable=True)
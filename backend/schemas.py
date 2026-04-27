from pydantic import BaseModel
from datetime import date
from typing import Optional, List

class TransactionBase(BaseModel):
    date: Optional[str] = None
    merchant: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None

class TransactionCreate(TransactionBase):
    pass

class Transaction(TransactionBase):
    id: int

    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    query: str
    transactions: List[Transaction]

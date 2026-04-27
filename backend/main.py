from fastapi import FastAPI, Depends, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import random
from datetime import datetime, timedelta

import models
import schemas
from database import engine, get_db
from services import ai_service

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Personal Expense Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/upload", response_model=List[schemas.Transaction])
async def upload_receipt(
    file: UploadFile = File(...), 
    db: Session = Depends(get_db)
):
    if not file.content_type.startswith("image/") and "pdf" not in file.content_type.lower():
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}")
    
    contents = await file.read()
    
    try:
        extracted_txs = ai_service.extract_transactions_from_image(contents, file.content_type)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
    saved_txs = []
    for tx_data in extracted_txs:
        db_tx = models.Transaction(**tx_data.model_dump())
        db.add(db_tx)
        db.commit()
        db.refresh(db_tx)
        saved_txs.append(db_tx)
        
    return saved_txs

@app.get("/api/transactions", response_model=List[schemas.Transaction])
def get_transactions(skip: int = 0, limit: int = 1000, db: Session = Depends(get_db)):
    return db.query(models.Transaction).order_by(models.Transaction.date.desc()).offset(skip).limit(limit).all()

@app.delete("/api/transactions/{transaction_id}")
def delete_transaction(transaction_id: int, db: Session = Depends(get_db)):
    transaction = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(transaction)
    db.commit()
    return {"message": "Transaction deleted"}

@app.post("/api/chat")
async def chat_with_assistant(request: schemas.ChatRequest):
    txs_dict = [tx.model_dump() for tx in request.transactions]
    answer = ai_service.ask_financial_assistant(request.query, txs_dict)
    return {"answer": answer}

@app.get("/api/seed")
def seed_transactions(db: Session = Depends(get_db)):
    categories = ["Food", "Shopping", "Transport", "Health", "Utilities", "Other"]
    merchants = ["Big Bazaar", "Amazon", "Ola Cab", "Apollo Pharmacy", "BESCOM", "Zomato", "Swiggy", "D-Mart"]
    
    start_date = datetime(2026, 1, 1)
    end_date = datetime(2026, 4, 30)
    delta = end_date - start_date
    
    saved = []
    for _ in range(50):
        random_days = random.randrange(delta.days)
        tx_date = start_date + timedelta(days=random_days)
        
        db_tx = models.Transaction(
            date=tx_date.strftime("%Y-%m-%d"),
            merchant=random.choice(merchants),
            amount=round(random.uniform(10.0, 5000.0), 2),
            category=random.choice(categories)
        )
        db.add(db_tx)
        saved.append(db_tx)
    
    try:
        db.commit()
        return {"message": "50 transactions seeded successfully!", "count": len(saved)}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database Error (Disk Full?): {str(e)}")

@app.get("/api/import-github")
def import_github(db: Session = Depends(get_db)):
    import urllib.request
    import sqlite3
    import tempfile
    import os
    
    try:
        url = "https://raw.githubusercontent.com/KabhileshS/AI_mini_project/main/AI_mini/expenses.db"
        with tempfile.NamedTemporaryFile(delete=False, suffix=".db") as tmp:
            tmp_path = tmp.name
        
        urllib.request.urlretrieve(url, tmp_path)
            
        conn = sqlite3.connect(tmp_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name != 'sqlite_sequence';")
        tables = [t[0] for t in cursor.fetchall()]
        
        table_name = "transactions"
        if "transactions" not in tables and "expenses" in tables:
            table_name = "expenses"
        elif "transactions" not in tables and len(tables) > 0:
            table_name = tables[0]
            
        cursor.execute(f"SELECT * FROM {table_name}")
        rows = cursor.fetchall()
        col_names = [description[0].lower() for description in cursor.description]
        
        imported = 0
        for row in rows:
            row_dict = dict(zip(col_names, row))
            
            db_tx = models.Transaction(
                date=str(row_dict.get("date", "2026-01-01")),
                merchant=str(row_dict.get("merchant", "Unknown GitHub Merchant")),
                amount=float(row_dict.get("amount", row_dict.get("total", 0.0))),
                category=str(row_dict.get("category", "Other"))
            )
            db.add(db_tx)
            imported += 1
            
        db.commit()
        
        # Get row counts for debugging
        table_counts = {}
        for t in tables:
            cursor.execute(f"SELECT COUNT(*) FROM {t}")
            table_counts[t] = cursor.fetchone()[0]
            
        conn.close()
        os.remove(tmp_path)
        
        return {"message": f"Success! Imported {imported} transactions from GitHub.", "tables_found": tables, "row_counts": table_counts}
    except Exception as e:
        db.rollback()
        return {"error": str(e)}
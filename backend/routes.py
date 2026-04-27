from fastapi import APIRouter, UploadFile
from database import SessionLocal
from models import Transaction
from gemini_service import extract_data
from PIL import Image

router = APIRouter()

@router.post("/upload")
async def upload(file: UploadFile):
    db = SessionLocal()

    image = Image.open(file.file)
    data = extract_data(image)

    transaction = Transaction(
        date=data.get("date", ""),
        merchant=data.get("merchant", ""),
        amount=float(data.get("amount", 0)),
        category="Others"
    )

    db.add(transaction)
    db.commit()

    return data


@router.get("/transactions")
def get_transactions():
    db = SessionLocal()
    return db.query(Transaction).all()
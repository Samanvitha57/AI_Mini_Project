import os
import google.generativeai as genai
import json
from typing import List, Dict, Any
from schemas import TransactionCreate
from datetime import datetime
from dotenv import load_dotenv
import re

load_dotenv()

def configure_genai():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY environment variable is not set in backend.")
    genai.configure(api_key=api_key)

def clean_transaction_data(item: dict) -> dict:
    cleaned = {}
    
    # Clean date
    date_val = str(item.get("date", "")).strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", date_val):
        cleaned["date"] = date_val
    else:
        cleaned["date"] = None
        
    # Clean merchant
    merchant_val = str(item.get("merchant", "")).strip()
    if merchant_val.lower() == "null" or merchant_val.lower() == "none":
        merchant_val = ""
    cleaned["merchant"] = merchant_val if merchant_val else "Unknown Merchant"
    
    # Clean amount
    amount_val = item.get("amount")
    if isinstance(amount_val, (int, float)):
        cleaned["amount"] = float(amount_val)
    else:
        amt_str = str(amount_val).replace("$", "").replace("₹", "").replace(",", "").strip()
        try:
            cleaned["amount"] = float(amt_str)
        except ValueError:
            cleaned["amount"] = 0.0
            
    # Clean category
    cat_val = str(item.get("category", "")).strip().title()
    valid_categories = ["Food", "Shopping", "Transport", "Health", "Utilities", "Other"]
    
    category_map = {
        "Groceries": "Food",
        "Dining": "Food",
        "Restaurant": "Food",
        "Supermarket": "Food",
        "Market": "Food",
        "Electronics": "Shopping",
        "Retail": "Shopping",
        "Store": "Shopping",
        "Fuel": "Transport",
        "Gas": "Transport",
        "Medical": "Health",
        "Pharmacy": "Health",
        "Bills": "Utilities",
        "Entertainment": "Other"
    }
    
    if cat_val in valid_categories:
        cleaned["category"] = cat_val
    elif cat_val in category_map:
        cleaned["category"] = category_map[cat_val]
    else:
        cleaned["category"] = "Other"
        
    return cleaned

def extract_transactions_from_image(image_bytes: bytes, mime_type: str = "image/jpeg") -> List[TransactionCreate]:
    configure_genai()
    # Using the requested model
    model = genai.GenerativeModel("gemini-3.1-flash-lite-preview")

    prompt = """
    Analyze the uploaded receipt or bank statement image. 
    Extract the transaction details and return ONLY a JSON array of objects. 
    Each object must have exactly these keys: 
    - "date" (format YYYY-MM-DD, if missing use null)
    - "merchant" (string name of the store, if missing use null)
    - "amount" (float number, positive value, if missing use null)
    - "category" (STRICTLY choose exactly one of: Food, Shopping, Transport, Health, Utilities, Other. For retail clothing or electronics choose Shopping. For grocery stores, supermarkets, or restaurants choose Food. For pharmacies or medical, choose Health.)

    Do not return any markdown formatting, only the raw JSON array. If you find no transactions, return an empty array [].
    """

    try:
        if "pdf" in mime_type.lower():
            import tempfile
            with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
                tmp.write(image_bytes)
                tmp_path = tmp.name
                
            uploaded_file = genai.upload_file(path=tmp_path, mime_type=mime_type)
            response = model.generate_content([
                uploaded_file,
                prompt
            ])
            os.remove(tmp_path)
            try:
                genai.delete_file(uploaded_file.name)
            except:
                pass
        else:
            response = model.generate_content([
                {"mime_type": mime_type, "data": image_bytes},
                prompt
            ])
        
        text_response = response.text
        if text_response.startswith("```json"):
            text_response = text_response[7:-3]
        elif text_response.startswith("```"):
            text_response = text_response[3:-3]
        
        data = json.loads(text_response.strip())
        transactions = []
        for item in data:
            c_data = clean_transaction_data(item)
            transactions.append(
                TransactionCreate(
                    date=c_data["date"],
                    merchant=c_data["merchant"],
                    amount=c_data["amount"],
                    category=c_data["category"]
                )
            )
        return transactions
    except Exception as e:
        print(f"Error calling Gemini: {e}")
        raise ValueError(f"Failed to extract transactions: {str(e)}")

def ask_financial_assistant(query: str, transactions: List[Dict[str, Any]]) -> str:
    configure_genai()
    model = genai.GenerativeModel("gemini-3.1-flash-lite-preview")
    
    for tx in transactions:
        if tx.get("date"):
            tx["date"] = str(tx["date"])
            
    prompt = f"""
    You are a highly intelligent financial assistant for a Personal Expense Tracker app.
    The user has asked the following question: "{query}"
    
    Here is the user's transaction data in JSON format:
    {json.dumps(transactions)}
    
    Analyze the transaction data and provide a concise, helpful, and direct answer to the user's question.
    Do not use markdown formatting.
    """
    
    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        print(f"Error calling Gemini for chat: {e}")
        return "I'm sorry, I couldn't analyze the transactions right now. Please try again later."

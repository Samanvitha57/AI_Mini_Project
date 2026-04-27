import os
import sys

# Ensure we can import from the current directory
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal
from models import Transaction

def main():
    db = SessionLocal()
    
    # Keywords in the merchant name that should definitely be "Food" instead of "Shopping"
    food_keywords = [
        'whole foods', 'market', 'grocery', 'groceries', 'mart', 'supermarket',
        'kfc', 'mcdonald', 'restaurant', 'cafe', 'coffee', 'pizza', 'burger', 'bakery', 'deli'
    ]
    
    print("Scanning database for miscategorized Shopping items...")
    
    # Find all transactions currently categorized as Shopping
    transactions = db.query(Transaction).filter(Transaction.category == 'Shopping').all()
    count = 0
    
    for tx in transactions:
        merchant_lower = tx.merchant.lower()
        
        # If any of the food keywords are in the merchant name, change it to Food
        if any(keyword in merchant_lower for keyword in food_keywords):
            tx.category = 'Food'
            count += 1
            print(f"  -> Fixed: '{tx.merchant}' is now 'Food' (was Shopping)")
            
    db.commit()
    print("-" * 50)
    print(f"✅ Successfully fixed {count} incorrectly categorized transactions!")
    print("You can now refresh your web dashboard.")

if __name__ == "__main__":
    main()

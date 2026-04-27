import os
import sys
import json
import urllib.request
import tempfile
import time
from urllib.error import URLError

# Ensure we can import from the current directory
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal
from models import Transaction
from services.ai_service import extract_transactions_from_image

def fetch_github_directory(url: str):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode())
    except URLError as e:
        print(f"Failed to fetch {url}: {e}")
        return []

def process_file(item, db):
    file_name = item['name']
    download_url = item['download_url']
    
    if not download_url:
        return
        
    # We only process supported image/pdf formats
    if not file_name.lower().endswith(('.jpg', '.jpeg', '.png', '.pdf')):
        return
        
    mime_type = "image/jpeg"
    if file_name.lower().endswith(".png"):
        mime_type = "image/png"
    elif file_name.lower().endswith(".pdf"):
        mime_type = "application/pdf"
        
    print(f"\n=> Processing {file_name}...")
    
    try:
        # Download file
        req_file = urllib.request.Request(download_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req_file) as f:
            file_bytes = f.read()
            
        print(f"  Downloaded {len(file_bytes)} bytes. Running AI extraction (this may take 5-10 seconds)...")
        
        # Extract transactions using our existing Gemini logic
        transactions = extract_transactions_from_image(file_bytes, mime_type)
        
        if not transactions:
            print("  No transactions found.")
        else:
            for t in transactions:
                db_tx = Transaction(
                    date=t.date,
                    merchant=t.merchant,
                    amount=t.amount,
                    category=t.category
                )
                db.add(db_tx)
            db.commit()
            print(f"  Successfully imported {len(transactions)} transaction(s)!")
            
        # Sleep to avoid hitting Gemini Free Tier rate limits (15 Requests Per Minute)
        print("  Sleeping for 5 seconds to respect AI rate limits...")
        time.sleep(5)
        
    except Exception as e:
        print(f"  Error processing {file_name}: {e}")
        db.rollback()

def main():
    print("=" * 60)
    print("Starting Bulk AI Import from GitHub Repositories...")
    print("=" * 60)
    
    db = SessionLocal()
    
    # 1. Process AI_Dataset Folder
    print("\nFetching files from AI_Dataset...")
    dataset_url = "https://api.github.com/repos/KabhileshS/AI_mini_project/contents/AI_Dataset"
    files = fetch_github_directory(dataset_url)
    for item in files:
        process_file(item, db)
        
    # 2. Process Input_Data/Dataset_1 Folder
    print("\nFetching files from Input_Data/Dataset_1...")
    dataset_1_url = "https://api.github.com/repos/KabhileshS/AI_mini_project/contents/Input_Data/Dataset_1"
    files_1 = fetch_github_directory(dataset_1_url)
    for item in files_1:
        process_file(item, db)
        
    # 3. Process Input_Data/Dataset_2 Folder
    print("\nFetching files from Input_Data/Dataset_2...")
    dataset_2_url = "https://api.github.com/repos/KabhileshS/AI_mini_project/contents/Input_Data/Dataset_2"
    files_2 = fetch_github_directory(dataset_2_url)
    for item in files_2:
        process_file(item, db)

    print("\n" + "=" * 60)
    print("✅ Done! All raw images and PDFs from GitHub have been processed.")
    print("You can now refresh your web dashboard to see all the data.")
    print("=" * 60)

if __name__ == "__main__":
    main()

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL)

try:
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        print("Database connected successfully!")
except Exception as e:
    print("Database connection failed:", e)
"""
- load_dotenv() reads your .env file.
- os.getenv() retrieves your Neon connection string.
- create_engine() creates SQLAlchemy's database engine.
"""
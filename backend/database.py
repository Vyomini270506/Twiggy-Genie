import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL)
Base = declarative_base()
"""
- load_dotenv() reads your .env file.
- os.getenv() retrieves your Neon connection string.
- create_engine() creates SQLAlchemy's database engine.
"""
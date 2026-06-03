from sqlmodel import SQLModel, create_engine
import os

sqlite_file_name = "data/database.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"

engine = create_engine(sqlite_url, echo=True)

def create_db_and_tables():
    # Asegurar que el directorio de datos existe
    os.makedirs("data", exist_ok=True)
    SQLModel.metadata.create_all(engine)

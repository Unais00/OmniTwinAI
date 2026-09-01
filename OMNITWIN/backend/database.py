import os
import urllib.parse
from pathlib import Path
from dotenv import load_dotenv
import pyodbc
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base

# Load environment variables from .env
env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=env_path)

DB_TYPE = os.getenv("DB_TYPE", "mssql").lower()
DB_SERVER = os.getenv("DB_SERVER", "localhost")
DB_PORT = os.getenv("DB_PORT", "")  # Empty by default for local Windows Named Pipes/Shared Memory
DB_NAME = os.getenv("DB_NAME", "OmniTwinDB")
DB_USER = os.getenv("DB_USER", "sa")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_DRIVER = os.getenv("DB_DRIVER", "ODBC Driver 18 for SQL Server")
DB_TRUSTED_CONNECTION = os.getenv("DB_TRUSTED_CONNECTION", "yes").lower() in ("yes", "true", "1")
DB_TRUST_SERVER_CERTIFICATE = os.getenv("DB_TRUST_SERVER_CERTIFICATE", "yes")

# Base Declarative Model
Base = declarative_base()


def get_raw_odbc_conn_str(db_name: str = None) -> str:
    target_db = db_name if db_name else DB_NAME
    server_target = f"{DB_SERVER},{DB_PORT}" if DB_PORT else DB_SERVER
    driver_str = f"DRIVER={{{DB_DRIVER}}};SERVER={server_target};DATABASE={target_db};"

    if DB_TRUSTED_CONNECTION:
        driver_str += "Trusted_Connection=yes;"
    else:
        driver_str += f"UID={DB_USER};PWD={DB_PASSWORD};"

    if DB_TRUST_SERVER_CERTIFICATE.lower() in ("yes", "true", "1"):
        driver_str += "TrustServerCertificate=yes;"

    return driver_str


def get_database_url() -> str:
    """
    Constructs the database connection URL for SQLAlchemy.
    Supports MSSQL via pyodbc and SQLite fallback.
    """
    if DB_TYPE == "sqlite":
        sqlite_file = Path(__file__).resolve().parent / "omnitwin.db"
        return f"sqlite:///{sqlite_file}"

    raw_conn = get_raw_odbc_conn_str(DB_NAME)
    params = urllib.parse.quote_plus(raw_conn)
    return f"mssql+pyodbc:///?odbc_connect={params}"


DATABASE_URL = get_database_url()

# Initialize SQLAlchemy Engine
try:
    if DB_TYPE == "sqlite":
        engine = create_engine(
            DATABASE_URL,
            connect_args={"check_same_thread": False}
        )
    else:
        engine = create_engine(
            DATABASE_URL,
            pool_pre_ping=True,
            pool_recycle=3600,
            pool_size=10,
            max_overflow=20
        )
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
except Exception as e:
    print(f"⚠️ Warning: Database engine initialization failed: {e}")
    engine = None
    SessionLocal = None


def get_db():
    """
    FastAPI Dependency to yield a database session per request.
    """
    if SessionLocal is None:
        yield None
        return

    db = SessionLocal()
    try:
        yield db
    except Exception as exc:
        db.rollback()
        raise exc
    finally:
        db.close()


def ensure_database_exists():
    """
    Connects to MSSQL master database to create DB_NAME if it doesn't exist yet.
    """
    if DB_TYPE != "mssql":
        return

    try:
        master_conn_str = get_raw_odbc_conn_str("master")
        conn = pyodbc.connect(master_conn_str, autocommit=True, timeout=5)
        cursor = conn.cursor()
        cursor.execute(f"SELECT name FROM sys.databases WHERE name = N'{DB_NAME}'")
        row = cursor.fetchone()
        if not row:
            print(f"[INFO] Database '{DB_NAME}' not found. Creating it now...")
            cursor.execute(f"CREATE DATABASE [{DB_NAME}]")
            print(f"[OK] Database '{DB_NAME}' created successfully.")
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"[NOTICE] Database check: {e}")


def init_db():
    """
    Creates database tables if they do not exist.
    """
    if DB_TYPE == "mssql":
        ensure_database_exists()

    if engine is None:
        print("[WARNING] Database engine not available. Skipping table creation.")
        return False

    try:
        # Import models so Base.metadata knows all tables
        import models
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        Base.metadata.create_all(bind=engine)
        print("[OK] MSSQL Database connected and tables verified successfully.")

        # Seed default admin if missing
        import crud
        with SessionLocal() as db:
            crud.seed_default_admin(db)

        return True
    except Exception as e:
        print(f"[WARNING] Could not connect to MSSQL Server ({e}). The API will operate with local JSON history fallback.")
        return False

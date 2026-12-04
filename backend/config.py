import os
from pathlib import Path
from typing import List, Optional
from dotenv import load_dotenv

# Base repository directory (SmartHostel/)
BASE_DIR = Path(__file__).resolve().parent.parent

# Load local .env if present (never overrides already-set platform environment variables)
load_dotenv(BASE_DIR / ".env", override=False)


def _parse_bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


APP_ENV: str = os.getenv("APP_ENV", "development").strip().lower()
IS_PRODUCTION: bool = APP_ENV == "production"

DEBUG: bool = _parse_bool("DEBUG", False)
ENABLE_API_DOCS: bool = _parse_bool("ENABLE_API_DOCS", not IS_PRODUCTION)
REQUIRE_ML_MODELS: bool = _parse_bool("REQUIRE_ML_MODELS", True)
ENABLE_SIMULATOR: bool = _parse_bool("ENABLE_SIMULATOR", True)
ENABLE_DEMO_SEED: bool = _parse_bool("ENABLE_DEMO_SEED", True)
ALLOW_DEVICE_AUTO_REGISTER: bool = _parse_bool("ALLOW_DEVICE_AUTO_REGISTER", False)
ALLOW_EPHEMERAL_SQLITE: bool = _parse_bool("ALLOW_EPHEMERAL_SQLITE", False)

# JWT Configuration
_INSECURE_SECRET_DEFAULTS = {
    "",
    "your-super-secret-key-change-in-production",
    "change-me",
    "changeme",
    "secret",
    "dev-secret",
}
_DEV_FALLBACK_SECRET = "dev-only-local-smarthostel-jwt-key-do-not-use-in-prod"
_raw_secret = os.getenv("SECRET_KEY", "").strip()
SECRET_KEY: str = _raw_secret if _raw_secret else ("" if IS_PRODUCTION else _DEV_FALLBACK_SECRET)
ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

# CORS Configuration
_raw_cors = os.getenv("CORS_ORIGINS", "").strip()
if _raw_cors:
    CORS_ORIGINS: List[str] = [o.strip().rstrip("/") for o in _raw_cors.split(",") if o.strip()]
elif IS_PRODUCTION:
    CORS_ORIGINS = []
else:
    CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]

# Database Configuration (PostgreSQL via DATABASE_URL or SQLite via SQLITE_DB_PATH)
_raw_db_url = os.getenv("DATABASE_URL", "").strip()
if _raw_db_url.startswith("postgres://"):
    _raw_db_url = "postgresql://" + _raw_db_url[len("postgres://") :]

DEFAULT_SQLITE_PATH = "/var/data/smarthostel.db" if IS_PRODUCTION else str(BASE_DIR / "smarthostel.db")
SQLITE_DB_PATH: str = os.getenv("SQLITE_DB_PATH", DEFAULT_SQLITE_PATH).strip()

if _raw_db_url:
    DATABASE_URL: str = _raw_db_url
    IS_SQLITE: bool = DATABASE_URL.startswith("sqlite")
else:
    resolved_sqlite = os.path.abspath(SQLITE_DB_PATH)
    DATABASE_URL = f"sqlite:///{resolved_sqlite}"
    IS_SQLITE = True

# Demo Account & IoT Token Configuration
DEMO_ADMIN_EMAIL: str = os.getenv("DEMO_ADMIN_EMAIL", "admin@smarthostel.com").strip()
DEMO_ADMIN_PASSWORD: Optional[str] = os.getenv("DEMO_ADMIN_PASSWORD") or (
    None if IS_PRODUCTION else "admin123"
)
DEMO_STUDENT_EMAIL: str = os.getenv("DEMO_STUDENT_EMAIL", "student@smarthostel.com").strip()
DEMO_STUDENT_PASSWORD: Optional[str] = os.getenv("DEMO_STUDENT_PASSWORD") or (
    None if IS_PRODUCTION else "student123"
)
IOT_DEVICE_TOKEN: Optional[str] = os.getenv("IOT_DEVICE_TOKEN") or (
    None if IS_PRODUCTION else "esp32_demo_room_101"
)

_WEAK_PASSWORDS = {
    "",
    "admin",
    "admin123",
    "student",
    "student123",
    "password",
    "password123",
    "123456",
    "12345678",
    "changeme",
    "smarthostel",
}


def ensure_database_storage_ready() -> None:
    """Ensure SQLite parent directory exists and prevent accidental ephemeral app-dir storage in production."""
    if not IS_SQLITE:
        return

    # Extract path from sqlite:///... (skip :memory:)
    prefix = "sqlite:///"
    if not DATABASE_URL.startswith(prefix):
        return
    raw_path = DATABASE_URL[len(prefix) :]
    if raw_path == ":memory:":
        return

    db_file = Path(raw_path).resolve()
    app_dir = BASE_DIR.resolve()
    is_inside_app_dir = db_file == app_dir or app_dir in db_file.parents

    if IS_PRODUCTION and is_inside_app_dir and not ALLOW_EPHEMERAL_SQLITE:
        raise RuntimeError(
            "Production SQLite database cannot be stored inside the ephemeral application directory. "
            "Mount a persistent disk (e.g. /var/data) and set SQLITE_DB_PATH=/var/data/smarthostel.db, "
            "or configure DATABASE_URL for PostgreSQL."
        )

    parent = db_file.parent
    try:
        parent.mkdir(parents=True, exist_ok=True)
        # Verify directory is writable
        if not os.access(parent, os.W_OK):
            raise PermissionError(f"Directory is not writable: {parent}")
    except Exception as exc:
        raise RuntimeError(
            f"Database storage directory is unavailable ({parent}). "
            "Ensure the persistent disk is mounted or configure DATABASE_URL."
        ) from exc


def validate_demo_seed_config() -> None:
    """Ensure production demo seed credentials and IoT tokens are explicitly set and non-weak."""
    if not IS_PRODUCTION or not ENABLE_DEMO_SEED:
        return

    for label, pw in (
        ("DEMO_ADMIN_PASSWORD", DEMO_ADMIN_PASSWORD),
        ("DEMO_STUDENT_PASSWORD", DEMO_STUDENT_PASSWORD),
    ):
        clean = (pw or "").strip()
        if clean.lower() in _WEAK_PASSWORDS or len(clean) < 10:
            raise RuntimeError(
                f"{label} must be set to a strong password (>= 10 chars, non-default) "
                "when APP_ENV=production and ENABLE_DEMO_SEED=true."
            )

    if IOT_DEVICE_TOKEN is not None:
        tok = IOT_DEVICE_TOKEN.strip()
        if tok == "esp32_demo_room_101" or len(tok) < 16:
            raise RuntimeError(
                "IOT_DEVICE_TOKEN must be >= 16 characters and cannot use the development placeholder in production."
            )


def validate_runtime_config() -> None:
    """Validate mandatory security, CORS, and storage settings before serving traffic."""
    if IS_PRODUCTION:
        if DEBUG:
            raise RuntimeError("DEBUG must be false when APP_ENV=production.")

        if SECRET_KEY.lower() in _INSECURE_SECRET_DEFAULTS or len(SECRET_KEY) < 32:
            raise RuntimeError(
                "SECRET_KEY must be set to a strong secret (>= 32 chars) in production."
            )

        if not CORS_ORIGINS or "*" in CORS_ORIGINS:
            raise RuntimeError(
                "CORS_ORIGINS must explicitly list allowed frontend origin(s) in production and cannot contain '*'."
            )

    ensure_database_storage_ready()
    validate_demo_seed_config()

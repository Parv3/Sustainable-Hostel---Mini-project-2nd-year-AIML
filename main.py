"""Root ASGI entrypoint forwarding to backend.main:app for default uvicorn main:app hosts."""

from backend.main import app

__all__ = ["app"]

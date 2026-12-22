"""Database session and engine management."""

from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from tracemind_storage.models import Base


class Database:
    """Manages SQLite database engine and sessions."""

    def __init__(self, database_url: str = "sqlite:///./tracemind.db"):
        self._engine: Engine = create_engine(
            database_url, connect_args={"check_same_thread": False}, pool_pre_ping=True
        )
        self._session_factory = sessionmaker(bind=self._engine, autocommit=False, autoflush=False)

    def create_tables(self) -> None:
        """Create all database tables."""
        Base.metadata.create_all(self._engine)

    def get_session(self) -> Session:
        """Return a new database session."""
        return self._session_factory()

    @property
    def engine(self) -> Engine:
        """Return the SQLAlchemy engine."""
        return self._engine

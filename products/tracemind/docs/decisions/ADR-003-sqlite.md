# ADR-003: SQLite for Persistent Trace Storage

## Status

Accepted

## Context

TraceMind is local-first with no mandatory cloud infrastructure. We need a zero-configuration, file-based database that supports ACID transactions, indexed queries, and versioned migrations.

## Decision

Use SQLite with SQLAlchemy 2.x and Alembic migrations:
- Single file database (`.sqlite` or `.db`)
- WAL mode for concurrent reads
- JSON columns for variable attributes (span attributes, events)
- Alembic for schema versioning
- Repository pattern for persistence abstraction

## Consequences

### Positive
- Zero configuration (just a file)
- ACID transactions
- Excellent read performance for trace queries
- Easy backup (copy the file)
- No database server to manage
- SQLAlchemy provides ORM and migration tooling

### Negative
- Single writer limitation (mitigated by local-first, single-user design)
- Not suitable for high-concurrency ingestion (not a target use case)
- JSON column querying is less efficient than dedicated document stores

## Alternatives considered

- **PostgreSQL**: Rejected — requires running a database server, not local-first
- **MongoDB**: Rejected — NoSQL, not ACID by default, overkill
- **JSON files**: Rejected — no transactions, poor query performance, no migrations
- **SQLite**: Selected — optimal for local-first, single-user forensic tool
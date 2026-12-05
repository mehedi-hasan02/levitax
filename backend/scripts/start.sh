#!/bin/sh
set -e

echo "Running database migrations..."
alembic upgrade head

if [ "$SEED_DEMO_DATA" = "true" ]; then
    echo "Loading demo data..."
    python -m app.seed.run
    echo "Loading knowledge documents..."
    python -m app.seed.ingest || echo "Knowledge documents not loaded. Run: python -m app.seed.ingest"
fi

exec "$@"
"""enable pgvector extension

Revision ID: 7c8a2cc7d9bb
Revises: ccecf01e0bdc
Create Date: 2026-11-23 23:15:01.867267

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import pgvector.sqlalchemy

# revision identifiers, used by Alembic.
revision: str = "7c8a2cc7d9bb"
down_revision: Union[str, Sequence[str], None] = "ccecf01e0bdc"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector SCHEMA public")


def downgrade() -> None:
    op.execute("DROP EXTENSION IF EXISTS vector")

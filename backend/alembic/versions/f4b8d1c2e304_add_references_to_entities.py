"""add references JSON column to core entities

Revision ID: f4b8d1c2e304
Revises: e9a1c3f4b501
Create Date: 2026-12-15 15:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f4b8d1c2e304'
down_revision: Union[str, Sequence[str], None] = 'e9a1c3f4b501'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_REFERENCE_TABLES = (
    'Expeditions',
    'Characters',
    'Patrons',
    'VesselClasses',
    'Vessels',
    'Stops',
)


def upgrade() -> None:
    """Add nullable references JSON column to all core entity tables."""
    for table in _REFERENCE_TABLES:
        op.add_column(
            table,
            sa.Column('references', sa.JSON(), nullable=True),
        )


def downgrade() -> None:
    """Remove references JSON column from all core entity tables."""
    for table in reversed(_REFERENCE_TABLES):
        op.drop_column(table, 'references')

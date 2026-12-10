"""add source_locale and translations to entities

Revision ID: e9a1c3f4b501
Revises: d7b2e4a1c903
Create Date: 2026-12-10 17:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e9a1c3f4b501'
down_revision: Union[str, Sequence[str], None] = 'd7b2e4a1c903'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TRANSLATABLE_TABLES = ('Expeditions', 'Stops', 'Characters', 'Patrons', 'VesselClasses')


def upgrade() -> None:
    """Add source_locale and translations JSON columns to translatable tables."""
    for table in _TRANSLATABLE_TABLES:
        op.add_column(
            table,
            sa.Column('source_locale', sa.String(), nullable=True, server_default='pt-BR'),
        )
        op.add_column(
            table,
            sa.Column('translations', sa.JSON(), nullable=True),
        )


def downgrade() -> None:
    """Remove source_locale and translations columns."""
    for table in reversed(_TRANSLATABLE_TABLES):
        op.drop_column(table, 'translations')
        op.drop_column(table, 'source_locale')

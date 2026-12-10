"""add historical sources to expeditions

Revision ID: f27046436402
Revises: bb6aa4ddb255
Create Date: 2026-12-10 12:12:14.950352

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f27046436402'
down_revision: Union[str, Sequence[str], None] = 'bb6aa4ddb255'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('Expeditions', sa.Column('historical_context', sa.Text(), nullable=True))
    op.add_column('Expeditions', sa.Column('primary_source_quote', sa.Text(), nullable=True))
    op.add_column('Expeditions', sa.Column('primary_source_ref', sa.String(), nullable=True))
    op.add_column('Expeditions', sa.Column('bibliography_links', sa.JSON(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('Expeditions', 'bibliography_links')
    op.drop_column('Expeditions', 'primary_source_ref')
    op.drop_column('Expeditions', 'primary_source_quote')
    op.drop_column('Expeditions', 'historical_context')

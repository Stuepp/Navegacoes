"""add indigenous_local_perspective to expeditions and stops

Revision ID: c3a9f1d2e840
Revises: f27046436402
Create Date: 2026-12-10 12:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3a9f1d2e840'
down_revision: Union[str, Sequence[str], None] = 'f27046436402'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('Expeditions', sa.Column('indigenous_local_perspective', sa.Text(), nullable=True))
    op.add_column('Stops', sa.Column('indigenous_local_perspective', sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('Stops', 'indigenous_local_perspective')
    op.drop_column('Expeditions', 'indigenous_local_perspective')

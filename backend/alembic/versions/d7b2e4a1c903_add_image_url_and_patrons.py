"""add image_url to characters/stops and patrons entity

Revision ID: d7b2e4a1c903
Revises: c3a9f1d2e840
Create Date: 2026-12-10 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd7b2e4a1c903'
down_revision: Union[str, Sequence[str], None] = 'c3a9f1d2e840'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'Patrons',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('title', sa.String(), nullable=True),
        sa.Column('kingdom_or_institution', sa.String(), nullable=True),
        sa.Column('era', sa.String(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('image_url', sa.String(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_Patrons_id'), 'Patrons', ['id'], unique=False)
    op.create_index(op.f('ix_Patrons_name'), 'Patrons', ['name'], unique=False)

    op.add_column('Stops', sa.Column('image_url', sa.String(), nullable=True))
    op.add_column('Characters', sa.Column('image_url', sa.String(), nullable=True))
    op.add_column(
        'Characters',
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('Patrons.id', ondelete='SET NULL'), nullable=True),
    )
    op.add_column(
        'Expeditions',
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('Patrons.id', ondelete='SET NULL'), nullable=True),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('Expeditions', 'patron_id')
    op.drop_column('Characters', 'patron_id')
    op.drop_column('Characters', 'image_url')
    op.drop_column('Stops', 'image_url')
    op.drop_index(op.f('ix_Patrons_name'), table_name='Patrons')
    op.drop_index(op.f('ix_Patrons_id'), table_name='Patrons')
    op.drop_table('Patrons')

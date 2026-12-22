"""add students.is_active

Revision ID: b2d5f8e31c64
Revises: a1c4e7d20b53
Create Date: 2026-12-22 23:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = 'b2d5f8e31c64'
down_revision = 'a1c4e7d20b53'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('students', schema=None) as batch_op:
        batch_op.add_column(sa.Column('is_active', sa.Boolean(), server_default=sa.text('true'), nullable=False))


def downgrade():
    with op.batch_alter_table('students', schema=None) as batch_op:
        batch_op.drop_column('is_active')

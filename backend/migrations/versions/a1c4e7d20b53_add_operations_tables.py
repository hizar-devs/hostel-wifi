"""add allocations, complaints, payments and announcements

Revision ID: a1c4e7d20b53
Revises: 90bfa68e53a9
Create Date: 2026-12-22 22:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'a1c4e7d20b53'
down_revision = '90bfa68e53a9'
branch_labels = None
depends_on = None

TS = dict(timezone=True)
NOW = sa.text('now()')


def _timestamps():
    return [
        sa.Column('created_at', sa.DateTime(**TS), server_default=NOW, nullable=False),
        sa.Column('updated_at', sa.DateTime(**TS), server_default=NOW, nullable=False),
    ]


def upgrade():
    op.create_table('room_allocations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('student_id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('created_by_admin_id', sa.Integer(), nullable=True),
        *_timestamps(),
        sa.CheckConstraint('end_date IS NULL OR end_date >= start_date', name=op.f('ck_room_allocations_dates_valid')),
        sa.ForeignKeyConstraint(['created_by_admin_id'], ['admin_users.id'], name=op.f('fk_room_allocations_created_by_admin_id_admin_users'), ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], name=op.f('fk_room_allocations_room_id_rooms'), ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['student_id'], ['students.id'], name=op.f('fk_room_allocations_student_id_students'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_room_allocations')),
    )
    op.create_index(op.f('ix_room_allocations_student_id'), 'room_allocations', ['student_id'])
    op.create_index('ix_room_allocations_room_active', 'room_allocations', ['room_id', 'end_date'])
    op.create_index('uq_room_allocations_active_student', 'room_allocations', ['student_id'],
                    unique=True, postgresql_where=sa.text('end_date IS NULL'))

    # Backfill: turn each existing students.room_id into a current allocation.
    op.execute(
        "INSERT INTO room_allocations (student_id, room_id, start_date) "
        "SELECT id, room_id, CURRENT_DATE FROM students WHERE room_id IS NOT NULL"
    )

    op.create_table('complaints',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('complaint_code', sa.String(length=32), nullable=False),
        sa.Column('student_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=120), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('category', sa.String(length=24), nullable=False),
        sa.Column('priority', sa.String(length=16), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('assigned_admin_id', sa.Integer(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(**TS), nullable=True),
        *_timestamps(),
        sa.CheckConstraint("category IN ('Maintenance', 'Electrical', 'Plumbing', 'Internet', 'Cleanliness', 'Security', 'Other')", name=op.f('ck_complaints_category_allowed')),
        sa.CheckConstraint("priority IN ('Low', 'Medium', 'High', 'Urgent')", name=op.f('ck_complaints_priority_allowed')),
        sa.CheckConstraint("status IN ('Open', 'In Progress', 'Resolved', 'Closed')", name=op.f('ck_complaints_status_allowed')),
        sa.ForeignKeyConstraint(['assigned_admin_id'], ['admin_users.id'], name=op.f('fk_complaints_assigned_admin_id_admin_users'), ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['student_id'], ['students.id'], name=op.f('fk_complaints_student_id_students'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_complaints')),
        sa.UniqueConstraint('complaint_code', name=op.f('uq_complaints_complaint_code')),
    )
    op.create_index(op.f('ix_complaints_student_id'), 'complaints', ['student_id'])
    op.create_index(op.f('ix_complaints_assigned_admin_id'), 'complaints', ['assigned_admin_id'])
    op.create_index('ix_complaints_status_priority', 'complaints', ['status', 'priority'])

    op.create_table('complaint_events',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('complaint_id', sa.Integer(), nullable=False),
        sa.Column('event_type', sa.String(length=24), nullable=False),
        sa.Column('actor_type', sa.String(length=16), nullable=False),
        sa.Column('actor_id', sa.Integer(), nullable=True),
        sa.Column('old_value', sa.String(length=120), nullable=True),
        sa.Column('new_value', sa.String(length=120), nullable=True),
        sa.Column('comment', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(**TS), nullable=False),
        sa.CheckConstraint("event_type IN ('created', 'status_changed', 'priority_changed', 'assigned', 'comment')", name=op.f('ck_complaint_events_event_type_allowed')),
        sa.CheckConstraint("actor_type IN ('admin', 'student', 'system')", name=op.f('ck_complaint_events_actor_type_allowed')),
        sa.ForeignKeyConstraint(['complaint_id'], ['complaints.id'], name=op.f('fk_complaint_events_complaint_id_complaints'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_complaint_events')),
    )
    op.create_index(op.f('ix_complaint_events_complaint_id'), 'complaint_events', ['complaint_id'])

    op.create_table('payments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('payment_code', sa.String(length=32), nullable=False),
        sa.Column('student_id', sa.Integer(), nullable=False),
        sa.Column('billing_month', sa.Date(), nullable=False),
        sa.Column('amount_due', sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column('amount_paid', sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column('due_date', sa.Date(), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('method', sa.String(length=16), nullable=True),
        sa.Column('reference', sa.String(length=64), nullable=True),
        sa.Column('paid_at', sa.DateTime(**TS), nullable=True),
        sa.Column('recorded_by_admin_id', sa.Integer(), nullable=True),
        *_timestamps(),
        sa.CheckConstraint("status IN ('Pending', 'Partial', 'Paid', 'Overdue')", name=op.f('ck_payments_status_allowed')),
        sa.CheckConstraint("method IS NULL OR method IN ('Cash', 'Bank Transfer', 'Online', 'Other')", name=op.f('ck_payments_method_allowed')),
        sa.CheckConstraint('amount_due >= 0', name=op.f('ck_payments_amount_due_non_negative')),
        sa.CheckConstraint('amount_paid >= 0 AND amount_paid <= amount_due', name=op.f('ck_payments_amount_paid_range')),
        sa.ForeignKeyConstraint(['recorded_by_admin_id'], ['admin_users.id'], name=op.f('fk_payments_recorded_by_admin_id_admin_users'), ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['student_id'], ['students.id'], name=op.f('fk_payments_student_id_students'), ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_payments')),
        sa.UniqueConstraint('payment_code', name=op.f('uq_payments_payment_code')),
    )
    op.create_index(op.f('ix_payments_student_id'), 'payments', ['student_id'])
    op.create_index('uq_payments_student_month', 'payments', ['student_id', 'billing_month'], unique=True)
    op.create_index('ix_payments_status_due', 'payments', ['status', 'due_date'])

    op.create_table('announcements',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=120), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('severity', sa.String(length=16), nullable=False),
        sa.Column('is_published', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.Column('published_at', sa.DateTime(**TS), nullable=False),
        sa.Column('expires_at', sa.DateTime(**TS), nullable=True),
        sa.Column('created_by_admin_id', sa.Integer(), nullable=True),
        *_timestamps(),
        sa.CheckConstraint("severity IN ('info', 'warning', 'critical')", name=op.f('ck_announcements_severity_allowed')),
        sa.CheckConstraint('expires_at IS NULL OR expires_at > published_at', name=op.f('ck_announcements_expiry_valid')),
        sa.ForeignKeyConstraint(['created_by_admin_id'], ['admin_users.id'], name=op.f('fk_announcements_created_by_admin_id_admin_users'), ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_announcements')),
    )
    op.create_index(op.f('ix_announcements_published_at'), 'announcements', ['published_at'])


def downgrade():
    op.drop_table('announcements')
    op.drop_table('payments')
    op.drop_table('complaint_events')
    op.drop_table('complaints')
    op.drop_table('room_allocations')

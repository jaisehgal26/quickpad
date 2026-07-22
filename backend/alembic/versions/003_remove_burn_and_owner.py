"""remove burn-after-reading and management tokens

Revision ID: 003
Revises: 002
Create Date: 2026-07-22
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_table("burn_events")
    op.drop_column("notes", "burn_after_reading")
    op.drop_column("notes", "burn_status")
    op.drop_column("notes", "management_token_hash")
    op.execute("DROP TYPE IF EXISTS burn_status")


def downgrade() -> None:
    burn_status = sa.Enum(
        "disabled", "armed", "triggered", "completed", name="burn_status", create_type=False
    )
    op.execute(
        "CREATE TYPE burn_status AS ENUM ('disabled', 'armed', 'triggered', 'completed'); "
        "ALTER TYPE burn_status OWNER TO CURRENT_USER;"
    )
    op.add_column(
        "notes",
        sa.Column("management_token_hash", sa.String(64), nullable=False, server_default=""),
    )
    op.alter_column("notes", "management_token_hash", server_default=None)
    op.add_column(
        "notes",
        sa.Column("burn_after_reading", sa.Boolean(), nullable=False, server_default="false"),
    )
    op.add_column(
        "notes",
        sa.Column("burn_status", burn_status, nullable=False, server_default="disabled"),
    )
    op.create_table(
        "burn_events",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("note_id", sa.UUID(), nullable=False),
        sa.Column("triggered_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("triggered_by_session", sa.String(64), nullable=True),
        sa.Column("status", sa.String(20), nullable=False),
        sa.ForeignKeyConstraint(["note_id"], ["notes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )

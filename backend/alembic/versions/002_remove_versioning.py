"""remove versioning

Revision ID: 002
Revises: 001
Create Date: 2026-07-22
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_index("ix_note_versions_note_id_version", table_name="note_versions")
    op.drop_table("note_versions")
    op.drop_column("notes", "last_version_snapshot_at")
    op.drop_column("notes", "version")


def downgrade() -> None:
    op.add_column(
        "notes",
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
    )
    op.add_column(
        "notes",
        sa.Column("last_version_snapshot_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_table(
        "note_versions",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("note_id", sa.UUID(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("version_number", sa.Integer(), nullable=False),
        sa.Column("created_by_session", sa.String(length=64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["note_id"], ["notes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_note_versions_note_id_version",
        "note_versions",
        ["note_id", "version_number"],
    )

def note_path(slug: str) -> str:
    return f"/{slug}"


def note_url(slug: str, frontend_url: str) -> str:
    return f"{frontend_url.rstrip('/')}{note_path(slug)}"


def note_readonly_path(token: str) -> str:
    """Read-only links deliberately do not contain the slug: the slug is the edit key."""
    return f"/r/{token}"

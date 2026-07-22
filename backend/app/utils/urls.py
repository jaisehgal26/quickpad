def note_path(slug: str) -> str:
    return f"/{slug}"


def note_url(slug: str, frontend_url: str) -> str:
    return f"{frontend_url.rstrip('/')}{note_path(slug)}"


def note_readonly_path(slug: str, token: str) -> str:
    return f"{note_path(slug)}?view=readonly&token={token}"

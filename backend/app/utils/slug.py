import re
import secrets

RESERVED_SLUGS = frozenset({
    "about",
    "admin",
    "api",
    "contact",
    "favicon.ico",
    "health",
  "login",
  "n",
  "new",
    "privacy",
    "settings",
    "static",
    "terms",
    "ws",
})

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

ADJECTIVES = [
    "calm", "blue", "swift", "quiet", "bright", "soft", "clear", "warm", "cool", "gentle",
    "bold", "fresh", "light", "deep", "wild", "still", "quick", "safe", "free", "open",
]

NOUNS = [
    "river", "panda", "cloud", "stone", "leaf", "wave", "moon", "star", "pine", "oak",
    "fox", "owl", "lake", "peak", "dawn", "dusk", "fern", "reed", "brook", "mist",
]

BLOCKED_WORDS = frozenset({"badword"})


def is_reserved_slug(slug: str) -> bool:
    return slug.lower() in RESERVED_SLUGS


def validate_custom_slug(slug: str) -> str | None:
    if len(slug) < 3 or len(slug) > 50:
        return "Slug must be 3–50 characters"
    if is_reserved_slug(slug):
        return "This URL is reserved"
    if "--" in slug or slug.startswith("-") or slug.endswith("-"):
        return "Invalid slug format"
    if not SLUG_PATTERN.match(slug):
        return "Only lowercase letters, numbers, and hyphens allowed"
    for part in slug.split("-"):
        if part in BLOCKED_WORDS:
            return "This URL is not available"
    return None


def slug_unavailability_reason(slug: str) -> tuple[str, str] | None:
    """Return (reason, message) when a slug cannot be used."""
    normalized = slug.strip().lower()
    if is_reserved_slug(normalized):
        return "reserved", "This URL is reserved"
    error = validate_custom_slug(normalized)
    if error:
        return "invalid", error
    return None


def generate_random_slug() -> str:
    adj = secrets.choice(ADJECTIVES)
    noun = secrets.choice(NOUNS)
    token = secrets.token_hex(2)
    return f"{adj}-{noun}-{token}"

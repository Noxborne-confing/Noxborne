"""Extract hashtags, mentions, links, emails and Iranian phone numbers."""
from __future__ import annotations

import re

from .digits import to_english_digits

_HASHTAG = re.compile(r"#([\w\u0600-\u06ff\u200c]+)")
_MENTION = re.compile(r"(?<![\w.])@([A-Za-z0-9_.]{2,})")
_LINK = re.compile(r"https?://[^\s<>()\[\]\"']+|www\.[^\s<>()\[\]\"']+")
_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_PHONE = re.compile(r"(?:\+98|0098|0)?9\d{9}\b")


def extract_hashtags(text: str) -> list[str]:
    return _HASHTAG.findall(text or "")


def extract_mentions(text: str) -> list[str]:
    return _MENTION.findall(text or "")


def extract_links(text: str) -> list[str]:
    return [m.rstrip(".,،؛:!?؟") for m in _LINK.findall(text or "")]


def extract_emails(text: str) -> list[str]:
    return _EMAIL.findall(text or "")


def extract_phones(text: str) -> list[str]:
    """Iranian mobiles, normalized to 09xxxxxxxxx (Persian digits accepted)."""
    normalized = re.sub(r"(?<=\d)[ -](?=\d)", "", to_english_digits(text or ""))
    found = _PHONE.findall(normalized)
    out: list[str] = []
    for p in found:
        p = re.sub(r"^(?:\+98|0098|98)", "0", p)
        if not p.startswith("0"):
            p = "0" + p
        if p not in out:
            out.append(p)
    return out

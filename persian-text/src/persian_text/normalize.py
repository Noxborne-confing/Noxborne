"""Normalization and cleaning of Persian text."""
from __future__ import annotations

import re
import unicodedata

ZWNJ = "\u200c"

_CHAR_MAP = str.maketrans({
    "ي": "ی", "ى": "ی", "ئ": "ی", "ك": "ک", "ة": "ه", "ۀ": "ه",
    "ؤ": "و", "إ": "ا", "أ": "ا", "ٱ": "ا", "آ": "آ", "ۀ": "ه",
    "ە": "ه", "ڕ": "ر", "ڵ": "ل", "ێ": "ی", "ۆ": "و", "ڤ": "ف",
    "ﷲ": "الله", "﷼": "ریال", "\u00a0": " ", "\u200f": "", "\u200e": "",
    "\ufeff": "", "ـ": "",  # tatweel
})
_DIACRITICS = re.compile(r"[\u064b-\u0652\u0670\u0640]")
# prefixes that join with ZWNJ: می‌ نمی‌
_PREFIX = re.compile(r"(?<![\w\u200c])(ن?می)\s+(?=[\w])")
# suffixes that join with ZWNJ
_SUFFIX = re.compile(r"\s+(ها|های|هایی|ام|ات|اش|مان|تان|شان|تر|ترین|ای|یی)(?=[\s\.,،؛:؟!\)\]]|$)")
_SPACE_BEFORE_PUNCT = re.compile(r"\s+([،؛:؟!٪\)\]\}»\.])")
_SPACE_AFTER_OPEN = re.compile(r"([\(\[\{«])\s+")
_MISSING_SPACE_AFTER_PUNCT = re.compile(r"([،؛:؟!])(?=[^\s\d])")
_MULTI_PUNCT = re.compile(r"([؟!])\1{2,}")
_ELLIPSIS = re.compile(r"\.{3,}|…")
_SPACES = re.compile(r"[ \t]+")
_BLANK_LINES = re.compile(r"\n{3,}")


def normalize_chars(text: str) -> str:
    """Convert Arabic look-alike letters to Persian ones."""
    return unicodedata.normalize("NFC", text).translate(_CHAR_MAP)


def remove_diacritics(text: str) -> str:
    """Remove Arabic vowel marks (اعراب) and tatweel."""
    return _DIACRITICS.sub("", text)


def collapse_spaces(text: str, *, keep_newlines: bool = True) -> str:
    if keep_newlines:
        text = "\n".join(_SPACES.sub(" ", line).strip() for line in text.split("\n"))
        return _BLANK_LINES.sub("\n\n", text).strip()
    return re.sub(r"\s+", " ", text).strip()


def fix_zwnj(text: str) -> str:
    """Fix نیم‌فاصله: می روم -> می‌روم, کتاب ها -> کتاب‌ها."""
    text = _PREFIX.sub(r"\1" + ZWNJ, text)
    text = _SUFFIX.sub(ZWNJ + r"\1", text)
    # space around existing ZWNJ
    text = re.sub(r"\s*" + ZWNJ + r"\s*", ZWNJ, text)
    text = re.sub(ZWNJ + "{2,}", ZWNJ, text)
    return text


def fix_punctuation(text: str) -> str:
    text = _ELLIPSIS.sub("…", text)
    text = _SPACE_BEFORE_PUNCT.sub(r"\1", text)
    text = _SPACE_AFTER_OPEN.sub(r"\1", text)
    text = _MISSING_SPACE_AFTER_PUNCT.sub(r"\1 ", text)
    text = _MULTI_PUNCT.sub(r"\1\1", text)
    # English comma/semicolon/question in Persian context
    text = re.sub(r"(?<=[\u0600-\u06ff]),", "،", text)
    text = re.sub(r"(?<=[\u0600-\u06ff]);", "؛", text)
    text = re.sub(r"(?<=[\u0600-\u06ff])\?", "؟", text)
    return text


def fix_quotes(text: str) -> str:
    """Straight quotes around Persian text -> «گیومه»."""
    return re.sub(r'"([^"\n]+)"', r"«\1»", text)


def clean(
    text: str,
    *,
    diacritics: bool = True,
    zwnj: bool = True,
    punctuation: bool = True,
    quotes: bool = True,
    spaces: bool = True,
) -> str:
    """Full cleanup pipeline. Safe on empty/None-like input (empty str)."""
    if not text:
        return ""
    text = normalize_chars(str(text))
    if diacritics:
        text = remove_diacritics(text)
    if quotes:
        text = fix_quotes(text)
    if zwnj:
        text = fix_zwnj(text)
    if punctuation:
        text = fix_punctuation(text)
    if spaces:
        text = collapse_spaces(text)
    return text


# Alias many users expect
normalize = clean

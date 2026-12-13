"""Detection, counting, readability, similarity, censoring, sorting, slugs."""
from __future__ import annotations

import difflib
import re
from collections.abc import Iterable, Sequence

from .normalize import ZWNJ, clean, normalize_chars

_PERSIAN = re.compile(r"[\u0600-\u06ff]")
_LETTER = re.compile(r"[^\W\d_]", re.UNICODE)
_WORD = re.compile(r"[\w\u200c]+", re.UNICODE)
_SENTENCE = re.compile(r"[.!؟?…]+")
_ALPHABET = "ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی"
_ORDER = {c: i for i, c in enumerate(_ALPHABET)}
_TRANSLIT = {
    "ا": "a", "آ": "a", "ب": "b", "پ": "p", "ت": "t", "ث": "s", "ج": "j",
    "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ذ": "z", "ر": "r", "ز": "z",
    "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "z", "ط": "t", "ظ": "z",
    "ع": "", "غ": "gh", "ف": "f", "ق": "q", "ک": "k", "گ": "g", "ل": "l",
    "م": "m", "ن": "n", "و": "v", "ه": "h", "ی": "y", "ء": "", "ؤ": "v",
}


def persian_ratio(text: str) -> float:
    letters = _LETTER.findall(text or "")
    if not letters:
        return 0.0
    return sum(1 for c in letters if _PERSIAN.match(c)) / len(letters)


def is_persian(text: str, *, threshold: float = 0.5) -> bool:
    return persian_ratio(text) >= threshold


def words(text: str) -> list[str]:
    return _WORD.findall(clean(text))


def word_count(text: str) -> int:
    return len(words(text))


def sentence_count(text: str) -> int:
    parts = [p for p in _SENTENCE.split(text or "") if p.strip()]
    return len(parts)


def char_count(text: str, *, spaces: bool = False) -> int:
    text = text or ""
    return len(text) if spaces else len(re.sub(r"\s", "", text))


def reading_time(text: str, *, wpm: int = 180) -> float:
    """Minutes to read (Persian average ~180 wpm)."""
    return round(word_count(text) / max(wpm, 1), 2)


def readability(text: str) -> dict[str, float | str]:
    """Simple heuristic score 0-100 (higher = easier). Not a scientific index."""
    ws = words(text)
    if not ws:
        return {"score": 0.0, "level": "خالی", "avg_sentence_words": 0.0,
                "avg_word_chars": 0.0}
    avg_sent = len(ws) / max(sentence_count(text), 1)
    avg_word = sum(len(w) for w in ws) / len(ws)
    score = max(0.0, min(100.0, 110 - avg_sent * 1.6 - avg_word * 4))
    level = "آسان" if score >= 70 else "متوسط" if score >= 45 else "سخت"
    return {"score": round(score, 1), "level": level,
            "avg_sentence_words": round(avg_sent, 1),
            "avg_word_chars": round(avg_word, 1)}


def slugify(text: str, *, persian: bool = False) -> str:
    """'سلام دنیا!' -> 'سلام-دنیا' (persian=True) or 'slam-dnya'."""
    text = clean(text).lower()
    if persian:
        text = re.sub(r"[^\w\u200c]+", "-", text, flags=re.UNICODE)
    else:
        text = "".join(_TRANSLIT.get(c, c) for c in text)
        text = re.sub(r"[^a-z0-9]+", "-", text)
    return re.sub(r"-{2,}", "-", text).strip("-")


def censor(text: str, bad_words: Iterable[str], *, mask: str = "***") -> str:
    out = text or ""
    for w in sorted({b.strip() for b in bad_words if b and b.strip()},
                    key=len, reverse=True):
        out = re.sub(re.escape(w), mask, out, flags=re.IGNORECASE)
    return out


def similarity(a: str, b: str) -> float:
    """0..1 combining sequence and word-set similarity on cleaned text."""
    a_c, b_c = clean(a), clean(b)
    if not a_c and not b_c:
        return 1.0
    if not a_c or not b_c:
        return 0.0
    seq = difflib.SequenceMatcher(None, a_c, b_c).ratio()
    wa, wb = set(a_c.split()), set(b_c.split())
    jac = len(wa & wb) / len(wa | wb) if wa | wb else 0.0
    return round((seq + jac) / 2, 4)


def sort_persian(items: Sequence[str]) -> list[str]:
    """Sort by Persian alphabet order (ا ب پ ت ...), not Unicode codepoints."""
    def key(s: str) -> list[tuple[int, str]]:
        return [(_ORDER.get("ا" if c == "آ" else c, 1000 + ord(c)), c)
                for c in normalize_chars(s).replace(ZWNJ, "")]
    return sorted(items, key=key)


def truncate(text: str, length: int, *, suffix: str = "…") -> str:
    text = clean(text)
    if len(text) <= length:
        return text
    cut = text[: max(length - len(suffix), 0)].rsplit(" ", 1)[0]
    return (cut or text[:length]) + suffix


def keyword_frequency(text: str, *, top: int = 10,
                      min_length: int = 3) -> list[tuple[str, int]]:
    stop = {"و", "در", "به", "از", "که", "این", "را", "با", "است", "برای",
            "آن", "یک", "می", "شود", "های", "ها", "تا", "بر", "هم", "نیز"}
    counts: dict[str, int] = {}
    for w in words(text):
        w = w.strip(ZWNJ)
        if len(w) >= min_length and w not in stop:
            counts[w] = counts.get(w, 0) + 1
    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:top]

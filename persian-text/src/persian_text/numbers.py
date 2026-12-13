"""Numbers to Persian words (and back, basic)."""
from __future__ import annotations

_ONES = ["صفر", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه",
         "ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده",
         "هفده", "هجده", "نوزده"]
_TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"]
_HUNDREDS = ["", "یکصد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد",
             "هفتصد", "هشتصد", "نهصد"]
_SCALES = ["", "هزار", "میلیون", "میلیارد", "تریلیون"]


def _under_1000(n: int) -> str:
    parts: list[str] = []
    h, rest = divmod(n, 100)
    if h:
        parts.append(_HUNDREDS[h])
    if rest >= 20:
        t, o = divmod(rest, 10)
        parts.append(_TENS[t])
        if o:
            parts.append(_ONES[o])
    elif rest:
        parts.append(_ONES[rest])
    return " و ".join(parts)


def number_to_words(n: int) -> str:
    """1234 -> یک هزار و دویست و سی و چهار ; supports negatives to trillions."""
    if not isinstance(n, int) or isinstance(n, bool):
        raise TypeError("number_to_words expects int")
    if n == 0:
        return "صفر"
    if n < 0:
        return "منفی " + number_to_words(-n)
    groups: list[str] = []
    scale = 0
    while n:
        n, chunk = divmod(n, 1000)
        if chunk:
            if scale >= len(_SCALES):
                raise ValueError("number too large")
            words = _under_1000(chunk)
            if scale and chunk == 1 and scale == 1:
                words = "یک"  # یک هزار
            groups.append(words + (" " + _SCALES[scale] if scale else ""))
        scale += 1
    return " و ".join(reversed(groups))


def ordinal(n: int) -> str:
    """1 -> اول, 2 -> دوم, 21 -> بیست و یکم"""
    special = {1: "اول", 2: "دوم", 3: "سوم"}
    if n in special:
        return special[n]
    words = number_to_words(n)
    if words.endswith("سه"):
        words = words[:-2] + "سوم"
        return words
    return words + "م"


_WORD_VALUES: dict[str, int] = {}
for _i, _w in enumerate(_ONES):
    _WORD_VALUES[_w] = _i
for _i, _w in enumerate(_TENS):
    if _w:
        _WORD_VALUES[_w] = _i * 10
for _i, _w in enumerate(_HUNDREDS):
    if _w:
        _WORD_VALUES[_w] = _i * 100
_WORD_VALUES.update({"صد": 100, "هزار": 1000})


def words_to_number(text: str) -> int:
    """Basic reverse: 'دویست و سی و چهار' -> 234, 'دو هزار' -> 2000."""
    tokens = [t for t in text.replace("‌", " ").split() if t != "و"]
    if not tokens:
        raise ValueError("empty")
    if tokens == ["صفر"]:
        return 0
    sign = 1
    if tokens[0] == "منفی":
        sign, tokens = -1, tokens[1:]
    scales = {"هزار": 1_000, "میلیون": 1_000_000, "میلیارد": 1_000_000_000}
    total = current = 0
    for tok in tokens:
        if tok in scales:
            total += (current or 1) * scales[tok]
            current = 0
        elif tok in _WORD_VALUES:
            current += _WORD_VALUES[tok]
        else:
            raise ValueError(f"unknown word: {tok}")
    return sign * (total + current)

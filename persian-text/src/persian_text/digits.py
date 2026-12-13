"""Digit conversion between English, Persian and Arabic digits."""
from __future__ import annotations

_EN = "0123456789"
_FA = "۰۱۲۳۴۵۶۷۸۹"
_AR = "٠١٢٣٤٥٦٧٨٩"
_TO_FA = str.maketrans(_EN + _AR, _FA + _FA)
_TO_EN = str.maketrans(_FA + _AR, _EN + _EN)
_TO_AR = str.maketrans(_EN + _FA, _AR + _AR)


def to_persian_digits(text: object) -> str:
    return str(text).translate(_TO_FA)


def to_english_digits(text: object) -> str:
    return str(text).translate(_TO_EN)


def to_arabic_digits(text: object) -> str:
    return str(text).translate(_TO_AR)


def format_number(value: int | float, *, persian: bool = True, separator: str = "٬") -> str:
    """1234567 -> ۱٬۲۳۴٬۵۶۷"""
    sign = "-" if value < 0 else ""
    value = abs(value)
    if isinstance(value, float) and not value.is_integer():
        whole, _, frac = f"{value:.10f}".rstrip("0").partition(".")
        grouped = f"{int(whole):,}".replace(",", separator)
        out = f"{sign}{grouped}٫{frac}"
    else:
        out = sign + f"{int(value):,}".replace(",", separator)
    return to_persian_digits(out) if persian else out.replace("٬", ",").replace("٫", ".")

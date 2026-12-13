"""persian-text — تمیز کردن و کار با متن فارسی، بدون وابستگی خارجی.

>>> from persian_text import clean
>>> clean("سلام  دنيا ! مي روم")
'سلام دنیا! می‌روم'
"""
from .analyze import (censor, char_count, is_persian, keyword_frequency,
                      persian_ratio, readability, reading_time, sentence_count,
                      similarity, slugify, sort_persian, truncate, word_count,
                      words)
from .digits import (format_number, to_arabic_digits, to_english_digits,
                     to_persian_digits)
from .extract import (extract_emails, extract_hashtags, extract_links,
                      extract_mentions, extract_phones)
from .normalize import (ZWNJ, clean, collapse_spaces, fix_punctuation,
                        fix_quotes, fix_zwnj, normalize, normalize_chars,
                        remove_diacritics)
from .numbers import number_to_words, ordinal, words_to_number

__version__ = "0.1.0"
__all__ = [
    "ZWNJ", "__version__", "censor", "char_count", "clean", "collapse_spaces",
    "extract_emails", "extract_hashtags", "extract_links", "extract_mentions",
    "extract_phones", "fix_punctuation", "fix_quotes", "fix_zwnj",
    "format_number", "is_persian", "keyword_frequency", "normalize",
    "normalize_chars", "number_to_words", "ordinal", "persian_ratio",
    "readability", "reading_time", "remove_diacritics", "sentence_count",
    "similarity", "slugify", "sort_persian", "to_arabic_digits",
    "to_english_digits", "to_persian_digits", "truncate", "word_count",
    "words", "words_to_number",
]

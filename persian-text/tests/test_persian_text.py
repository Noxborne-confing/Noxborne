import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from persian_text import (  # noqa: E402
    censor, clean, extract_emails, extract_hashtags, extract_links,
    extract_mentions, extract_phones, fix_zwnj, format_number, is_persian,
    keyword_frequency, number_to_words, ordinal, readability,
    remove_diacritics, similarity, slugify, sort_persian, to_english_digits,
    to_persian_digits, truncate, word_count, words_to_number,
)
from persian_text.cli import main  # noqa: E402


class TestClean(unittest.TestCase):
    def test_arabic_chars(self):
        self.assertEqual(clean("دنيا كتاب"), "دنیا کتاب")

    def test_zwnj_prefix_suffix(self):
        self.assertEqual(fix_zwnj("می روم"), "می‌روم")
        self.assertEqual(fix_zwnj("نمی دانم"), "نمی‌دانم")
        self.assertEqual(fix_zwnj("کتاب ها"), "کتاب‌ها")

    def test_spaces_punctuation(self):
        self.assertEqual(clean("سلام  دنیا !"), "سلام دنیا!")
        self.assertEqual(clean("خوبی ؟"), "خوبی؟")

    def test_quotes_ellipsis(self):
        self.assertIn("«سلام»", clean('گفت "سلام"'))
        self.assertIn("…", clean("صبر کن..."))

    def test_diacritics(self):
        self.assertEqual(remove_diacritics("سَلَام"), "سلام")

    def test_empty(self):
        self.assertEqual(clean(""), "")
        self.assertEqual(clean("   "), "")

    def test_idempotent(self):
        once = clean("سلام  دنيا ! مي روم به مدرسه ها")
        self.assertEqual(clean(once), once)


class TestDigitsNumbers(unittest.TestCase):
    def test_digits(self):
        self.assertEqual(to_persian_digits("1405"), "۱۴۰۵")
        self.assertEqual(to_english_digits("۱۴۰۵"), "1405")
        self.assertEqual(to_english_digits("١٤٠٥"), "1405")

    def test_format_number(self):
        self.assertEqual(format_number(1234567), "۱٬۲۳۴٬۵۶۷")
        self.assertEqual(format_number(-5), "-۵")

    def test_words(self):
        self.assertEqual(number_to_words(0), "صفر")
        self.assertEqual(number_to_words(21), "بیست و یک")
        self.assertEqual(number_to_words(234), "دویست و سی و چهار")
        self.assertEqual(number_to_words(1000), "یک هزار")
        self.assertEqual(number_to_words(-3), "منفی سه")
        self.assertIn("میلیون", number_to_words(2_000_000))

    def test_words_roundtrip(self):
        for n in (5, 42, 234, 2000, 15000):
            self.assertEqual(words_to_number(number_to_words(n)), n)

    def test_ordinal(self):
        self.assertEqual(ordinal(1), "اول")
        self.assertEqual(ordinal(2), "دوم")
        self.assertEqual(ordinal(5), "پنجم")


class TestExtract(unittest.TestCase):
    def test_all(self):
        t = "سلام #ایران @amir https://example.com a@b.com 09123456789"
        self.assertEqual(extract_hashtags(t), ["ایران"])
        self.assertEqual(extract_mentions(t), ["amir"])
        self.assertEqual(extract_links(t), ["https://example.com"])
        self.assertEqual(extract_emails(t), ["a@b.com"])
        self.assertEqual(extract_phones(t), ["09123456789"])

    def test_phone_persian_digits(self):
        self.assertEqual(extract_phones("۰۹۱۲۳۴۵۶۷۸۹"), ["09123456789"])
        self.assertEqual(extract_phones("+989123456789"), ["09123456789"])


class TestAnalyze(unittest.TestCase):
    def test_detect(self):
        self.assertTrue(is_persian("سلام دنیا"))
        self.assertFalse(is_persian("hello world"))

    def test_counts(self):
        self.assertEqual(word_count("سلام دنیا خوب"), 3)
        self.assertEqual(word_count(""), 0)

    def test_slug(self):
        self.assertEqual(slugify("سلام دنیا!", persian=True), "سلام-دنیا")
        self.assertTrue(slugify("سلام دنیا"))

    def test_censor_sort_similarity(self):
        self.assertEqual(censor("این بد است", ["بد"]), "این *** است")
        self.assertEqual(sort_persian(["پارسا", "بابک"])[0], "بابک")
        self.assertEqual(similarity("سلام", "سلام"), 1.0)
        self.assertLess(similarity("سلام دنیا", "خداحافظ"), 0.5)

    def test_readability_truncate_keywords(self):
        self.assertIn("score", readability("سلام. متن ساده است."))
        self.assertTrue(truncate("سلام دنیا این متن طولانی است", 12).endswith("…"))
        freq = keyword_frequency("پایتون پایتون کتاب")
        self.assertEqual(freq[0], ("پایتون", 2))

    def test_cli_words(self):
        self.assertEqual(main(["words", "21"]), 0)


if __name__ == "__main__":
    unittest.main()

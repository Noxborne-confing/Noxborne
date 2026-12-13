"""Run: PYTHONPATH=src python examples/demo.py"""
from persian_text import (clean, extract_hashtags, extract_phones,
                          format_number, number_to_words, readability,
                          similarity, slugify, sort_persian)

print(clean("سلام  دنيا ! مي روم به کتاب خانه ها ..."))
print(number_to_words(1405))
print(format_number(1234567))
print(slugify("آموزش برنامه نویسی پایتون", persian=True))
print(extract_hashtags("امروز #پایتون یاد گرفتم #برنامه‌نویسی"))
print(extract_phones("شماره من 09123456789 است"))
print(sort_persian(["پارسا", "بابک", "آرش", "تارا"]))
print(readability("سلام. این یک متن ساده است. خواندنش آسان است."))
print(similarity("سلام دنیا", "سلام دنیا!"))

# persian-text 📝

**تمیز کردن و کار با متن فارسی** — کتابخانه پایتون، بدون هیچ وابستگی خارجی.
Clean, normalize and analyze Persian (Farsi) text. Zero dependencies.

## نصب / Install

```bash
pip install persian-text        # یا از همین پوشه: pip install .
```

## مثال / Examples

```python
from persian_text import clean, number_to_words, slugify, extract_hashtags

clean("سلام  دنيا ! مي روم به مدرسه ها")
# 'سلام دنیا! می‌روم به مدرسه‌ها'

clean('او گفت "سلام"... بعد رفت ؟')
# 'او گفت «سلام»… بعد رفت؟'

number_to_words(1234)          # 'یک هزار و دویست و سی و چهار'
slugify("سلام دنیا", persian=True)   # 'سلام-دنیا'
extract_hashtags("سلام #ایران #برنامه‌نویسی")  # ['ایران', 'برنامه‌نویسی']
```

## قابلیت‌ها / Features

- **تمیز کردن:** ي/ك عربی → ی/ک فارسی، حذف اعراب و کشیدگی، نیم‌فاصله
  (می‌روم، کتاب‌ها)، فاصله و نشانه‌گذاری، گیومه «»
- **عددها:** تبدیل رقم فارسی/عربی/انگلیسی، عدد به حروف و برعکس،
  عدد ترتیبی (اول، دوم)، جداکننده هزارگان ۱٬۲۳۴٬۵۶۷
- **استخراج:** هشتگ، منشن، لینک، ایمیل، شماره موبایل ایران
- **تحلیل:** تشخیص فارسی بودن، شمارش کلمه/جمله، خوانایی، زمان خواندن،
  کلمات کلیدی، شباهت دو متن
- **ابزار:** اسلاگ فارسی/انگلیسی، سانسور کلمه، مرتب‌سازی الفبای فارسی،
  کوتاه کردن متن

## خط فرمان / CLI

```bash
persian-text clean file.txt
persian-text stats file.txt
persian-text words 1234
echo "سلام دنيا" | persian-text clean
```

## تست / Tests

```bash
python -m unittest discover -s tests -v
```

## مجوز / License

MIT — ساخته شده توسط امیرعلی حزباوی (Amirali Hezbavi)

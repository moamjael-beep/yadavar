# موتور محلی تشخیص گفتار TinyASR (فارسی/انگلیسی) — v289.147

این پوشه موتور تبدیل صوت به متن «ضبط جلسه» را به‌صورت کاملاً محلی (داخل مرورگر، بدون CDN و بدون سرور) نگه می‌دارد.

## منبع و مجوز

- موتور: [TinyASR](https://github.com/dkaraush/tinyasr) — متن‌باز تلگرام، مجوز Apache-2.0 (`LICENSE.txt`)، کامیت `388ffb2eb7d3ba39d9c6b39272f2d6a47b1dc454`، API نسخهٔ ۱۰.
- مدل: `en-fa.tzf.gz` (دوزبانهٔ فارسی/انگلیسی) و `silero_vad.onnx.gz` از [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR).

## فایل‌ها

| فایل | اندازه (بایت) | توضیح |
|---|---:|---|
| `tinyasr.manifest.json` | — | تعریف کامل دارایی‌ها (قالب `yadavar-tinyasr-manifest-v1`): نام، اندازه و sha256 هر فایل و تکه |
| `tinyasr-relaxed.wasm` | ۸۸۱٬۲۰۱ | هستهٔ WASM با relaxed-SIMD (اگر مرورگر پشتیبانی کند) |
| `tinyasr.wasm` | ۸۸۵٬۹۷۷ | هستهٔ WASM ساده (جایگزین خودکار) |
| `silero_vad.onnx.gz` | ۱٬۹۳۶٬۸۶۱ | VAD (Silero) فشرده |
| `en-fa.tzf.gz.part1..6` | هرکدام ۵٬۰۰۰٬۰۰۰ | تکه‌های مدل فشرده (gzip) |
| `en-fa.tzf.gz.part7` | ۱۱۱٬۶۳۱ | تکهٔ آخر |
| `stt-worker.js` | — | کارگر ماژول: خواندن manifest، دریافت/بررسی تکه‌ها، گشودن gzip جریانی، اجرای wasm |
| `stt-worklet.js` | ۱٬۱۶۶ | AudioWorklet دریافت صدای زنده و بازنمونه‌برداری به ۱۶kHz |
| `LICENSE.txt` | ۱۱٬۳۵۸ | متن مجوز Apache-2.0 |

مجموع دارایی‌های بارگذاری‌شده در بار اول: **۳۲٬۹۱۹٬۶۹۳ بایت** (هسته + VAD + مدل gzip)؛ هیچ فایلی از ۵MB بزرگ‌تر نیست تا آپلود روی گیت‌هاب پایدار بماند.

## بازسازی تکه‌ها

```js
// en-fa.tzf.gz (30,111,631B، sha256=026ec5da9f9eede7619f2c18e1fe2766a389dd6368f998572d2edc7cb9e36411)
// به تکه‌های 5,000,000 بایتی شکسته شده است. پیوستن part1..7 باید همان sha256 را بدهد.
```

فایل اصلی `en-fa.tzf.gz` روی سرور بارگذاری نمی‌شود؛ فقط تکه‌ها + manifest لازم است. تکه‌ها و manifest باید کنار `stt-worker.js` در مسیر `vendor/tinyasr/` قرار بگیرند.

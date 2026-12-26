// ════════════════════════════════════════════════════════════════════
// 🛡️  سرویس ورکر (Service Worker) برنامهٔ «یادآور صوتی»
// ════════════════════════════════════════════════════════════════════
//
// 📌 سرویس ورکر چیست؟
//    سرویس ورکر یک «مغز پنهان» در پس‌زمینهٔ مرورگر است که حتی وقتی
//    صفحه بسته باشد هم کار می‌کند. کارهای مهم این فایل:
//
//    1) ذخیرهٔ آفلاین: وقتی اینترنت قطع است، برنامه از حافظهٔ پنهان
//       (cache) بارگذاری می‌شود و کاربر می‌تواند یادآورهای قبلی را ببیند.
//
//    2) اعلان‌های پس‌زمینه: وقتی سررسید یک یادآور نزدیک می‌شود، حتی اگر
//       مرورگر بسته باشد، یک اعلان به کاربر نشان داده می‌شود.
//
//    3) همگام‌سازی دوره‌ای: هر چند ساعت یک‌بار مرورگر این فایل را بیدار
//       می‌کند تا یادآورها را بررسی کند و اعلان‌های لازم را بفرستد.
//
// ⚠️  نکتهٔ مهم: این فایل کاملاً جدا از صفحهٔ اصلی (HTML) اجرا می‌شود
//    و از طریق «پیام» (postMessage) با صفحه ارتباط برقرار می‌کند.
// ════════════════════════════════════════════════════════════════════


// ────────────────────────────────────────────────────────────────────
// 📦 بخش ۱: تنظیمات پایه و نام‌گذاری
// ────────────────────────────────────────────────────────────────────
// این متغیرها در سراسر فایل استفاده می‌شوند. اگر مقدار یکی را تغییر
// دادید، حتماً همان تغییر را در فایل HTML هم انجام دهید تا صفحه و
// سرویس ورکر با هم هماهنگ بمانند.

// نام «نسخهٔ حافظهٔ پنهان». هر بار که کد را تغییر دادید و در گیت‌هاب
// گذاشتید، این عدد را یکی بالا ببرید (مثلاً v17 → v18) تا مرورگر
// بداند باید فایل‌های جدید را دوباره دانلود کند.
// 🔧 v203: هماهنگ با APP_VERSION — Worker restart loop + MediaRecorder bg capture
// + pagehide wake-up full set (KEEPALIVE/CHECK_DEADLINES/SCHEDULE_TRIGGERS/sync).
// 🔧 v205: fresh audit — ممیزی کامل دوباره؛ تنها تغییر: اصلاح نویسهٔ چینی در کامنت بخش ۳.
// 🔧 v208: گارد حذف شخصِ دارای ارجاع در تسک‌ها (یکپارچگی داده) — تغییر فقط در HTML.
// 🔧 v289.19: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.20: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.21: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.22: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.23: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.24: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.25: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.26: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.27: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.28: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.29: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.30: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.31: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.32: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.33: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.34: bump CACHE_NAME برای هماهنگی با APP_VERSION (قانون آهنی #۳).
// 🔧 v289.91: bump — movies auto-sync like events (NET_connect + startup + 30min bg poll + cache fill on bg sync).
// 🔧 v289.92: bump — movies-sync tasks now show in "all tasks" view (isServerMovieTask filter fix) + moviesRenderFromServer pushes to DB_KEY + moviesSyncMainIfNeeded always syncs.
// 🔧 v289.93: bump — bulletproof shield: getDB injects MVSRV/EVSRV from cache on every read + setDB rescues deleted system items.
// 🔧 v289.94: bump — hamburger menu full options for sys net groups + auto-restore MVSRV/EVSRV after clear-all/group-delete + fix saveDB→setDB bug.
// 🔧 v289.94-2: bump — tasks auto-restore fix: snapshot live rows before delete + cache only !deleted + delayed sync after undelete.
// 🔧 v289.95: bump — remove delete-group from sys net hamburger menu + fast clear-all (no await) + movies auto-refresh timer (20min) + evSrv force-recreate after clear-all + cache preserve when all server rows tombstoned.
// 🔧 v289.96: bump — CRITICAL fix: clear-all actually deletes now (suppress setDB rescue + getDB shield during clear-all via _sysNetClearAllInProgress flag — was the root cause of "tasks don't delete" + "no updates come"). Also remove delete-group from urgent group + user-created network groups; deep-protect all network groups + urgent in isSystemProtectedGroup.
// 🔧 v289.97: bump — fix disrupted events/movies updates: retry loop (3s/10s/30s) for clear-all refresh + 90s cache-preserve guard (_sysNetClearedAt_) so the 12s poll can't overwrite fresh content while tombstone propagates. Weather: multi-source aggregate (BestMatch + GFS + ICON-Global → avg temps + majority-vote condition) + RainViewer precipitation radar map (rain+snow) below the 15-day meteogram.
// 🔧 v289.107: FUNDAMENTAL DEBUG + REAL TESTS (الزام کاربر: «خرابه . تمام برنامه را از اول تا آخر اشکال‌یابی اساسی کن . تا خودت تست واقعی نکردی متوقف نشو»). ROOT CAUSE PROVEN BY TEST, not guess: ev-sync mirrorTasks SELECTed net_tasks with explicit `select=...persist` → اگر migration-v28948 اجرا نشده، PostgREST 400 می‌داد → mirrorTasks در خط «خواندن جدول‌ها نشد HTTP 200/400» early-return می‌کرد → هیچ آینه‌ای ساخته نمی‌شد → events=0 در گروه (دقیقاً علامت «۷ پیدا شده ولی گروه صفر»). movies-sync ALREADY یک fallback داشت (retry بدون persist/kind روی 400) ولی ev-sync نداشت. FIX ev-sync (SERVER-SIDE — باید redeploy شود): (A) mirrorTasks SELECT → `select=*` (بدون persist صریح) → همیشه ok. (B) INSERT fallback: اگر POST 400 داد، بدنه را بدون persist/kind retry کن (مثل movies-sync). (C) cleanupPastTasks: اگر DELETE با فیلتر persist=eq.false 400 داد، بدون آن retry کن. حالا ev-sync migration-INDEPENDENT است. REAL TESTS اجرا شد (Node + esbuild transpile + mock fetch): TEST ۱ ev-sync mirrorTasks — migration RUN: ۷ آینه ✅؛ migration NOT RUN: ۷ آینه via fallback ✅ (قبلاً ۰ بود — باگ اثبات شد). TEST ۲ movies-sync upsertMovieTasks — هر دو سناریو ۲ تسک ✅. TEST ۳ client evSrvClientMirror (extracted از HTML واقعی با brace-matching) — ۷ آینه بدون persist/kind ✅. SQL CONSISTENCY: همهٔ ستون‌های استفاده‌شده موجود ✅، ولی UNIQUE(group_id, subgroup_id) در هیچ فایل SQL نبود → migration-v289107-net-tasks-unique.sql اضافه شد (duplicates را پاک + unique index partial می‌سازد) تا resolution=ignore-duplicates واقعاً کار کند. ⚠️ USER ACTION: (۱) ev-sync را redeploy کنید (کد عوض شده)؛ (۲) movies-sync را deploy کنید (نام دقیق movies-sync، Verify JWT off) — هنوز 404 است؛ (۳) migration-v289107-net-tasks-unique.sql را در SQL Editor اجرا کنید؛ (۴) migration-v28948-persist-movies.sql را هم اجرا کنید (اختیاری但现在推荐 برای محافظت persist).
// 🔧 v289.106: FIX for «آپدیت خودکار گروه رویدادها صفر است + فیلم و سریال خراب است + مدام پیام عکس می‌آید»: ROOT CAUSE = migration-v28948-persist-movies.sql NOT RUN → net_tasks lacks `persist` + `kind` columns → (1) ev-sync mirrorTasks INSERT (persist:true,kind:'event') → HTTP 400 → no event mirrors; (2) movies-sync INSERT (persist:true,kind:'movie'/'tv') → HTTP 400 → no movie mirrors; (3) client net_tasks SELECTs that listed persist/kind → HTTP 400 → no reads. This is why BOTH events (0 in group) AND movies (broken) failed together. CODE FIXES (client, take effect on refresh): (A) movies _notDeployed toast now gated by !silent — was firing on EVERY background moviesSyncNow poll (silent=true) → «مدام» annoyance; now only the manual «آپدیت الآن» button shows it, background polls update moviesStatus silently. (B) REVERTED v289.105 edit (C): removed persist/kind from client newTasks INSERT — so the client INSERT works EVEN IF the migration is not run (the columns default); persist is still set by ev-sync service_role when the migration IS run. (C) two net_tasks SELECTs (evSrvClientMirror + moviesRenderFromServer) changed from explicit column lists (which included persist/kind) to select('*') — so they succeed regardless of whether the columns exist. ⚠️ USER ACTION REQUIRED (not a code fix): run `migration-v28948-persist-movies.sql` in the Supabase SQL editor — it does `alter table net_tasks add column if not exists persist boolean` + `add column if not exists kind text` (idempotent). This makes the SERVER-side INSERTs (ev-sync + movies-sync) succeed → event mirrors + movie mirrors get created. ALSO deploy `movies-sync` edge function (name exactly «movies-sync», Verify JWT off) — the movies fetch still 404s without it.
// 🔧 v289.104: FIX for «هر جای برنامه تابع proxy-v2897 یا شماره‌دار داری به proxy خالی تغییر بده»: FN_NAME_HARDCODED map reverted to BARE names — proxy→proxy, market-proxy→market-proxy, product-search→product-search, app-backup→app-backup (was proxy→proxy-v2897, market-proxy→market-proxy-v2880, product-search→product-search-v2896, app-backup→app-backup-v2897). The user now deploys all edge functions with their SIMPLE names, so the client must call the simple names directly. Also: cache key bumped yadavar_fn_resolve_v2 → v3 (warmupFnResolver now clears stale v1+v2 caches that held proxy→proxy-v2897 overrides). All versioned deploy names in edge-function-*.ts headers changed to bare (deploy proxy, deploy market-proxy, deploy product-search, deploy app-backup, deploy contact-backup). No direct /functions/v1/<versioned> URLs existed — all went through resolveFnNameSync, so the map change is the complete fix. The 7 remaining versioned strings in HTML are filename refs (edge-function-proxy-v2897.ts etc.) — actual file names, kept as-is.
// 🔧 v289.103: FIX for «رویدادها: ۷ مورد پیدا کرده ولی نمایش در گروه صفر است» + «هر جای برنامه تابع movies خالی به کار بردی movies-sync قرار بده»: (A) evSrvClientMirror now does a SERVER-SIDE RECOVERY — after the client INSERT, it re-counts alive mirror tasks (owner_id='ev-sync', deleted=false); if alive=0 while net_events has rows (client INSERT failed on RLS for owner_id='ev-sync', OR all mirrors tombstoned), it clears EVSRV_LAST_KEY + forces evSrvInvoke (TTL bypass) so ev-sync rebuilds mirrorTasks server-side via service_role (bypasses RLS). ev-sync is confirmed deployed (it wrote the 7 net_events rows). Toast: «🛰️ رویدادها از سرور بازسازی شدند». (B) edge-function-movies.ts now has an explicit deploy header: «supabase functions deploy movies-sync --no-verify-jwt» with a warning that the name MUST be movies-sync (not bare «movies») — the code already calls movies-sync (MOVIES_FN='movies-sync', FN map 'movies-sync'→'movies-sync'); a bare «movies» deploy → 404 → movies fall back to client TMDB (VPN).
// 🔧 v289.119: bump — بازگرداندن اندازهٔ اصلی هدر + ۸ اصلاح واقعی جاوااسکریپت + بازطراحی منوی همبرگری/پنل‌ها/جزئیات تسک + escape ایمن شناسه‌ها.
// 🔧 v289.120: bump — radar Open-Meteo overlay + بازار جهانی با صف دو‌فازی pg_net + audit توابع لبه/اس‌کیو‌ال.
// 🔧 v289.121: bump — پاس کامل UI روی همهٔ منوها و صفحه‌های داخلی (فقط CSS در انتهای style + بدون تغییر هدر/شناسه‌ها/هندلرها).
// 🔧 v289.122: bump — الزام کاربر: «در هنگام لود برنامه مخصوصاً در هنگام تماس تلفنی با قطع یا اختلال اینترنت برنامه دیر لود میشود».
//   (۱) همهٔ fetchهای نصب/به‌روزرسانی/کش با AbortController timeout محدود شدند تا شبکهٔ ناپایدار (تماس تلفنی) نصب و بوت را قفل نکند.
//   (۲) مسیر HTML با کش: جستجوی ignoreSearch + fallback به پوستهٔ HTML/ریشه؛ مسیر بدون کش: timeout 5s → صفحهٔ آفلاین سریع.
//   (۳) updateAppShellInBackground تک‌پرواز + throttle (۱۵s) + timeout (version 3s / HTML 15s / shell 6s) — انبوه‌شدن درخواست‌ها در پس‌زمینه حذف شد.
//   (۴) گارد ضدحلقهٔ reload سمت SW: RELOAD_PLEASE حداکثر هر ۱۵ ثانیه و فقط هنگام تغییر واقعی نسخه.
//   (۵) کش تصویر زمان‌اجرا (yadavar-img-cache-v1) برای پوستر فیلم/سریال و عکس بازیکنان اسنوکر/تنیس (image.tmdb.org / themoviedb.org / thesportsdb.com / r2.thesportsdb.com / media.api-sports.io) —
//       cache-first + پاسخ‌های opaque مجاز + prune (۱۶۰ مورد) + حفظ در activate تا آفلاین/تماس تلفنی تصاویر از حافظهٔ گوشی بیایند.
// 🔧 v289.123: bump — ۴ اصلاح درخواستی کاربر: جلوگیری از صفرشدن کل داده در اجرای اول (migrateItem/shield/setDB guard/بکاپ خودکار/بوت امن/بازیابی جدیدترین بکاپ)، نرمال‌سازی کندل‌های مسطح RPC برای نمودارهای بازار (gmNormalizeKlines)، حفظ و بازسازی تسک‌های گروه‌های شبکه‌ای دستی کاربر در قطعی سرور (تعمیم همهٔ سپرها/cache به همهٔ netCodeها)، و رسم رنگ‌های ابر/برف/باران برای همهٔ دنیا روی نقشهٔ هواشناسی (گرید جهانی ۱۲×۲۰ با یک درخواست). جزئیات در changelog HTML و BEHAVIOR-SPEC.md.
// 🔧 v289.124: bump — بازگشت نقشهٔ هواشناسی به مدل استاندارد محلی Open-Meteo (حذف لکه‌های غول‌آسای گرید جهانی v289.123) + رفع سفید شدن نام نمادهای فعال بازار جهانی (قاعدهٔ #globalMarketBody .gm-sym-chip.active).
// 🔧 v289.125: bump — افزودن منبع رادار جدید LibreWXR (سازگار با RainViewer، بدون کلید، پوشش جهانی شامل ایران + ماهواره) به نقشهٔ هواشناسی؛ LibreWXR لایهٔ اصلی و RainViewer جایگزین خودکار (fallback)؛ مدل محلی Open-Meteo حفظ شد.
// 🔧 v289.126: bump — حذف کامل لایهٔ مدل محلی Open-Meteo (رنگ‌های بارش/برف/ابر) از نقشهٔ رادار؛ فقط OSM + ماهواره + رادار LibreWXR/RainViewer (با جایگزین خودکار).
// 🔧 v289.127: bump — ۳ اصلاح: (۱) دیده‌شدن عضو جدید گروه شبکه‌ای برای بقیه (اعلان members-refresh پس از SUBSCRIBED + نظرسنجی اعضای تب فعال + کانال جانبی)؛ (۲) حذف تسک‌های آینهٔ منابع غیرفعال رویدادها حتی persist=true/tombstone (سرور mirrorTasks + کلاینت evSrvClientMirror) + تلاش مجدد evPrefsSave؛ (۳) بازگشت آپدیت خودکار فیلم/سریال با گاردهای امن/بی‌صدا (ensure 3m، refresh TMDB 20m، sync سرور 30m، اولیه پس از اتصال، بازگشت تب، باز شدن پنل، پس از حذف همه). نیاز به redeploy دستی ev-sync.
// 🔧 v289.128: bump — ۳ اصلاح: (۱) حذف ردیف گروه‌های سیستمی رویدادها/فیلم از پنل «گروه‌های من»؛ (۲) همگام‌سازی خودکار زیرگروه‌های گروه شبکه‌ای (ستون subgroups + RPC net_set_subgroups + UI فقط-سازنده + Gist) تا عضو جدید/سایر اعضا زیرگروه‌ها را ببینند و تسک‌ها در روت نیفتند؛ (۳) رنکینگ کلی/سال اخیر و نتیجهٔ بازی اسنوکر (WST) کنار عکس بازیکنان + میزبان عکس WST در کش تصویر SW. نیاز به redeploy دستی ev-sync + migration-v289128-net-subgroups.sql.
// 🔧 v289.129: bump — ۳ اصلاح: (۱) عکس بازیکنان رویدادها: TheSportsDB اصلی + پروکسی تصویر wsrv.nl برای WST/TheSportsDB/TMDB + رفع انتظار مسدودکنندهٔ رنکینگ WST + سازگاری کش قدیمی؛ (۲) مسیر سروری فیلم/سریال action=movies در ev-sync (بدون فیلترشکن، بدون تابع proxy)؛ (۳) جداسازی گروه سیستمی از گروه شخصی: netSyncToMain(overrideGroup) + ترمیم id='net_<code>' + پاک‌سازی تسک‌های سروری نشت‌کرده تا تاریخچهٔ انجام‌شده در گروه خودش دیده شود. میزبان wsrv.nl به SW_IMG_HOSTS اضافه شد. نیاز به redeploy دستی ev-sync (SQL جدید لازم نیست).
// 🔧 v289.130: bump — «حذف همهٔ تسک‌ها» در گروه رویدادها تاریخچهٔ رویدادهای گذشتهٔ انجام‌شده (ev-sync، done=true، سررسید گذشته) را دیگر پاک نمی‌کند: حفظ محلی در DB_KEY + حفظ در cache + حذف سمت سرور فقط برای ردیف‌های دیگر (با کنار گذاشتن ردیف‌های تاریخچه) + محافظت orphan purge کلاینت. متن مودال و توست تعداد حفظ‌شده‌ها را نشان می‌دهد؛ MVSRV و دریافت خودکار رویدادهای تازه دست‌نخورده‌اند. Edge Function تغییر نکرد (همان redeploy v289.129 ev-sync لازم است؛ SQL جدید لازم نیست).
// 🔧 v289.131: bump — گروه‌های سیستمی EVSRV/MVSRV: کلید «حذف همهٔ تسک‌ها» به «🔄 آپدیت مجدد از سرور (افزودن موارد جدید — حفظ سابقه و انجام‌شده‌ها)» تبدیل شد (غیرمخرب: فقط fetch/sync ادغامی؛ هیچ ردیفی از DB/cache/سرور حذف نمی‌شود) + کلید جدید خطرناک «🗑 حذف همهٔ موارد کشف‌شده (شروع از نو)» با مودال ۴مرحله‌ای که حذف واقعی همه (شامل انجام‌شده‌ها/سابقه) را انجام می‌دهد. حفظ آرشیو در cache/DB با netCacheRowsKeepArchive + moviesMergeWithCache + محافظت done در orphan purge/سینک؛ Edge Function ev-sync v289.131 (محافظت done=true در mirrorTasks/cleanupPastTasks). نیاز به redeploy دستی ev-sync + Secret SUPABASE_SERVICE_ROLE_KEY؛ SQL جدید لازم نیست.
// 🔧 v289.132: bump — بازطراحی مجله خبری: اخبار جهان فقط خبرگزاری‌های خارجی فارسی‌زبان (بدون ترجمه)، اخبار ایران فقط خوشه‌های ≥۳ منبع با کامل‌ترین خبر، موضوع‌بندی سخت‌گیرانه (انتخاب سینما فقط سینما) و کش v2. نیاز به redeploy دستی Edge Function «news» v289.132-news؛ SQL جدید لازم نیست.
// 🔧 v289.133: bump — مجله خبری: نوار حوزهٔ ایران/جهان در بالای پنل + خوشه‌بندی جهان با ≥۲ منبع (ایران ≥۳) + بازطراحی کامل «مرور بدون فیلتر» (پنل جدید، قاب ایزولهٔ sandbox + postMessage، کوکی‌جار/ستوریج، نشانگر اتصال به سرور، خطاهای دقیق). نیاز به redeploy دستی «news» (v289.133-news) و «proxy» (v289.133-proxy)؛ SQL جدید لازم نیست.
// 🔧 v289.134: bump — رفع باگ «مرور بدون فیلتر»: آدرس پایهٔ بازنویسی در Supabase (مسیر /proxy بدون /functions/v1 → ۴۰۴ همهٔ دارایی‌ها) اصلاح شد + runtime دارایی‌های پویا (script/link/img/iframe/style ساخته‌شده با JS، innerHTML، fetch/XHR با credentials/mode درست، X-Proxy-Ref، هدرهای X-* سایت) و بازنویسی import/export ماژول‌های ES را پشتیبانی می‌کند. نیاز به redeploy دستی «proxy» (v289.134-proxy)؛ «news» همان v289.133-news؛ SQL جدید لازم نیست.
// 🔧 v289.135: bump — «سرعت بسیار پایین» مرور بدون فیلتر: کش مرورگر برای دارایی‌های ثابت (private, max-age) + استریم باینری (بدون بافر کامل) + پاسخ ۳۰۴ با ETag/Last-Modified + Access-Control-Max-Age=7200. نیاز به redeploy دستی «proxy» (v289.135-proxy)؛ «news» همان v289.133-news؛ ev-sync همان v289.131؛ SQL جدید لازم نیست.
// 🔧 v289.136: bump — جستجوی کالای سریع (تجمیع‌گر موازی: تولیدکنندهٔ رسمی + ووکامرس/باسلام/ایمالز/…؛ یک درخواست ~۱۵-۳۰s) + «سرور شخصی» برای مرور بدون فیلتر (localStorage: yadavar_unfilter_relay_v1). نیاز به redeploy دستی «product-search» (v289.136)؛ «proxy» بدون تغییر (v289.135-proxy)؛ «news» همان v289.133-news؛ ev-sync همان v289.131؛ SQL جدید لازم نیست.
// 🔧 v289.137: bump — نگهداشت ۲۴ ساعتهٔ اخبار: سرور news دیگر ردیف‌های ۲۴ ساعت اخیر را با fetched_at پاک نمی‌کند و فقط قدیمی‌تر از ۲۴ ساعت را حذف می‌کند؛ کش قبلی کلاینت با نتیجهٔ تازه ادغام می‌شود (منابع اجتماع، افزودن تازه‌ها، حذف فقط >۲۴ ساعت) و سقف ۶۰ خبری لیست حذف شد. نیاز به redeploy دستی «news» (v289.137-news)؛ «proxy» بدون تغییر (v289.135-proxy)؛ ev-sync همان v289.131؛ «product-search» همان v289.136-aggregator؛ SQL جدید لازم نیست.
// 🔧 v289.138: bump — رفع برگشت تیک «نمایش تسک‌های این گروه در همه کارها» برای گروه‌های سیستمی رویدادها/فیلم و سریال: showInAll=false کاربر در هر سه مسیر netEnsureGroupInMain / netRepairSysGroupEntries / rebuildSysNetGroupAfterDelete حفظ می‌شود (فقط رکورد بدون فیلد پیش‌فرض true می‌گیرد). هیچ Edge Function تغییری نکرد؛ فقط HTML/SW/version.txt بارگذاری شوند.
// 🔧 v289.139: bump — ویرایش متن والد تکرارشونده دیگر تکرارهای قبلیِ انجام‌شده را انجام‌نشده نمی‌کند: در saveItem (بخش REPEAT HANDLING ON EDIT) وضعیت done/completedAt فرزندان قبلی با سررسید یکسان به فرزندان تازه منتقل می‌شود. هیچ Edge Function تغییری نکرد؛ فقط HTML/SW/version.txt بارگذاری شوند.
// 🔧 v289.140: bump — صفحه‌های سطح‌بالای انحصاری (کلیک مستقیم روی منو/صفحهٔ دیگر بی‌درنگ صفحهٔ قبلی را بی‌صدا می‌بندد)، marker اتمیک تاریخچه، رد خودکار markerهای کهنه و بستن تک‌لایه‌ای با Back موبایل، ثبت Back برای منوی گروه/پیامک انبوه/راهنمای سرور شخصی/منوی اشخاص، سقف z-index overlayها زیر هدر. بدون تغییر Edge Function؛ فقط HTML/SW/version.txt بارگذاری شوند.
const CACHE_NAME = 'yadavar-cache-v289140';
const IMG_CACHE_NAME = 'yadavar-img-cache-v1';   // 🔧 v289.122: کش زمان‌اجرای تصاویر (پوستر/عکس بازیکن)
const SW_NET_TIMEOUT_MS = 5000;
const SW_VERSION_TIMEOUT_MS = 3000;
const SW_HTML_UPDATE_TIMEOUT_MS = 15000;
const SW_SHELL_UPDATE_TIMEOUT_MS = 6000;
const SW_IMG_TIMEOUT_MS = 9000;
const SW_IMG_CACHE_MAX = 160;
// 🔧 v289.128: میزبان عکس رسمی بازیکنان اسنوکر WST هم به کش تصویر افزوده شد
// 🔧 v289.129: میزبان پروکسی تصویر wsrv.nl (پروکسی WST/TheSportsDB/TMDB برای ایران + CORS)
const SW_IMG_HOSTS = ['image.tmdb.org', 'themoviedb.org', 'www.themoviedb.org', 'r2.thesportsdb.com', 'www.thesportsdb.com', 'thesportsdb.com', 'media.api-sports.io', 'images.gc.wstservices.co.uk', 'wsrv.nl'];
let _swLastVersionCheckAt = 0;
let _swVersionCheckRunning = false;
let _swLastReloadNotifyAt = 0;

// fetch با timeout (AbortController) — در شبکهٔ قطع/نیمه‌وصل (تماس تلفنی) هرگز نامحدود معلق نمی‌ماند
function swFetchWithTimeout(input, init, ms) {
  const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  if (!ctl) return fetch(input, init);
  const timer = setTimeout(function() { try { ctl.abort(); } catch(e) {} }, ms || SW_NET_TIMEOUT_MS);
  const opts = {};
  if (init) { for (const k in init) { try { opts[k] = init[k]; } catch(e) {} } }
  opts.signal = ctl.signal;
  return fetch(input, opts).finally(function() { clearTimeout(timer); });
}
// خواندن متن پاسخ با timeout (بدنهٔ پاسخ هم ممکن است روی شبکهٔ ناپایدار گیر کند)
async function swReadTextWithTimeout(res, ms) {
  if (!res) return '';
  if (!ms) return await res.text();
  return await Promise.race([
    res.text(),
    new Promise(function(_, rej) { setTimeout(function() { rej(new Error('body-timeout')); }, ms); })
  ]);
}
function swIsImgHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  for (let i = 0; i < SW_IMG_HOSTS.length; i++) {
    if (h === SW_IMG_HOSTS[i]) return true;
  }
  return false;
}
// نوتيفای امن reload — ضدحلقه (حداکثر یکی در ۱۵ ثانیه)
async function swNotifyReload(version, reason) {
  const now = Date.now();
  if (now - _swLastReloadNotifyAt < 15000) return false;
  _swLastReloadNotifyAt = now;
  try {
    const clientList = await clients.matchAll({ includeUncontrolled: true, type: 'window' });
    clientList.forEach(function(c) { try { c.postMessage({ type: 'RELOAD_PLEASE', version: version || CACHE_NAME, reason: reason || 'sw' }); } catch(e) {} });
    return true;
  } catch(e) { return false; }
}
async function swImgCachePut(cache, req, res) {
  try {
    try { await cache.delete(req); } catch(e) {}
    await cache.put(req, res);
    const keys = await cache.keys();
    if (keys.length > SW_IMG_CACHE_MAX) {
      const extra = keys.length - SW_IMG_CACHE_MAX;
      for (let i = 0; i < extra; i++) { try { await cache.delete(keys[i]); } catch(e) {} }
    }
  } catch(e) { /* سهمیه/خطای کش — بی‌صدا */ }
}

// نام پایگاه دادهٔ IndexedDB. این پایگاه داده بین سرویس ورکر و صفحهٔ
// HTML مشترک است و یادآورها + تاریخچهٔ اعلان‌ها را در خود نگه می‌دارد.
const IDB_NAME = 'yadavar_db';

// شمارهٔ نسخهٔ ساختار پایگاه داده. اگر ساختار جدول‌ها را تغییر دادید،
// این عدد را بالا ببرید. ⚠️  حتماً باید با مقدار داخل فایل HTML یکی باشد.
const IDB_VERSION = 2;

// نام سه «جدول» (object store) داخل پایگاه داده:
//   - reminders : یادآورها (یک ردیف برای هر یادآور)
//   - notif_log : تاریخچهٔ اعلان‌های ارسال‌شده (تا دوبار نفرستیم)
//   - backup    : نسخهٔ پشتیبان کامل دیتابیس (برای بازگردانی)
const STORE_REMINDERS = 'reminders';
const STORE_NOTIF_LOG = 'notif_log';
const STORE_BACKUP = 'backup';


// ────────────────────────────────────────────────────────────────────
// 📚 بخش ۲: فهرست منابعی که هنگام نصب، در حافظهٔ پنهان ذخیره می‌شوند
// ────────────────────────────────────────────────────────────────────
// این فهرست «پوستهٔ برنامه» (App Shell) نام دارد. وقتی سرویس ورکر
// برای اولین بار نصب می‌شود، تمام این فایل‌ها را دانلود و ذخیره
// می‌کند تا برنامه حتی بدون اینترنت هم باز شود.
const APP_SHELL = [
  './',                                  // صفحهٔ ریشه
  './speech-to-text-reminder.html',      // صفحهٔ اصلی برنامه
  './version.txt',                       // 🔧 v189: فایل کوچک نسخه (~50 bytes) — برای چک سبک
  './manifest.json',                     // فایل معرفی PWA
  './icon-192.png',                      // آیکون‌های مختلف
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './favicon-16.png',
  // 🔧 v284.0: فونت وزیرمتن محلی شد (fonts/ کنار برنامه) — precache از
  // حافظهٔ دستگاه؛ Sortable و Supabase هم درون‌خطی در HTML هستند و
  // هیچ URL بیرونی در APP_SHELL باقی نمی‌ماند
  './fonts/Vazirmatn-Light.woff2',
  './fonts/Vazirmatn-Regular.woff2',
  './fonts/Vazirmatn-Medium.woff2',
  './fonts/Vazirmatn-SemiBold.woff2',
  './fonts/Vazirmatn-Bold.woff2',
  './fonts/Vazirmatn-ExtraBold.woff2',
  './fonts/Vazirmatn-Black.woff2',
  // 🔧 v289.118: Leaflet محلی (نقشهٔ هواشناسی آفلاین/بدون CDN)
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/images/layers.png',
  './vendor/leaflet/images/layers-2x.png',
  './vendor/leaflet/images/marker-icon.png',
  './vendor/leaflet/images/marker-icon-2x.png',
  './vendor/leaflet/images/marker-shadow.png'
];


// ════════════════════════════════════════════════════════════════════
// 🗄️  بخش ۳: کمک‌توابع کار با IndexedDB
// ════════════════════════════════════════════════════════════════════
// IndexedDB یک پایگاه دادهٔ داخلی مرورگر است که می‌تواند حجم زیادی
// داده را به‌صورت کلید-مقدار ذخیره کند. این توابع، کارهای رایج را
// ساده می‌کنند: باز کردن پایگاه داده، خواندن همه، افزودن/به‌روزرسانی،
// حذف و پاک‌سازی.
//
// ⚠️  همهٔ این توابع «async» هستند چون کار با دیسک زمان‌بر است و
//    نباید صفحه را متوقف کنند.

// باز کردن (یا ساختن) پایگاه داده. اگر نسخهٔ جدید است، onupgradeneeded
// اجرا می‌شود و جدول‌ها ساخته می‌شوند.
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      // جدول یادآورها — با کلید اصلی 'id' و دو ایندکس برای جستجوی سریع
      if (!db.objectStoreNames.contains(STORE_REMINDERS)) {
        const store = db.createObjectStore(STORE_REMINDERS, { keyPath: 'id' });
        store.createIndex('deadline', 'deadline', { unique: false });
        store.createIndex('done', 'done', { unique: false });
      }
      // جدول تاریخچهٔ اعلان‌ها — کلید اصلی 'key' است
      if (!db.objectStoreNames.contains(STORE_NOTIF_LOG)) {
        db.createObjectStore(STORE_NOTIF_LOG, { keyPath: 'key' });
      }
      // جدول پشتیبان — بدون کلید مشخص (کلید به‌صورت دستی داده می‌شود)
      if (!db.objectStoreNames.contains(STORE_BACKUP)) {
        db.createObjectStore(STORE_BACKUP);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// خواندن تمام ردیف‌های یک جدول (به‌صورت آرایه)
async function idbGetAll(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([storeName], 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

// افزودن یا به‌روزرسانی یک ردیف در جدول (اگر کلید تکراری باشد، جایگزین می‌شود)
async function idbPut(storeName, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([storeName], 'readwrite');
    const req = tx.objectStore(storeName).put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

// حذف یک ردیف با کلید مشخص
async function idbDelete(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([storeName], 'readwrite');
    const req = tx.objectStore(storeName).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

// پاک کردن کامل یک جدول (تمام ردیف‌ها حذف می‌شوند)
async function idbClear(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([storeName], 'readwrite');
    const req = tx.objectStore(storeName).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}


// ════════════════════════════════════════════════════════════════════
// 🚀 بخش ۴: رویداد «نصب» (Install)
// ════════════════════════════════════════════════════════════════════
// این رویداد فقط یک‌بار و هنگام نصب اولیهٔ سرویس ورکر اجرا می‌شود.
// کار اصلی: دانلود تمام فایل‌های «پوستهٔ برنامه» و ذخیره در حافظهٔ پنهان.
// اگر دانلود یکی از فایل‌ها شکست خورد، نصب کل سرویس ورکر شکست نمی‌خورد
// (به‌خاطر Promise.allSettled) — فقط آن فایل ذخیره نمی‌شود.
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // هر فایل را جدا دانلود کن تا شکست یکی، بقیه را خراب نکند
      // 🔧 v289.122: هر فایل با timeout (۵s) — نصب روی شبکهٔ ناپایدار/تماس تلفنی گیر نمی‌کند
      await Promise.allSettled(
        APP_SHELL.map(async (url) => {
          try {
            const res = await swFetchWithTimeout(url, { mode: url.startsWith('http') ? 'cors' : 'same-origin' }, SW_NET_TIMEOUT_MS);
            if (res && (res.ok || res.type === 'opaque')) {
              await cache.put(url.startsWith('./') ? new Request(url) : url, res.clone());
            }
          } catch(e) {
            console.warn('[SW] Cache failed for', url, e);
          }
        })
      );
      // بلافاصله سرویس ورکر را فعال کن (بدون انتظار برای بسته شدن همهٔ تب‌ها)
      await self.skipWaiting();
    })()
  );
});


// ════════════════════════════════════════════════════════════════════
// ♻️ بخش ۵: رویداد «فعال‌سازی» (Activate)
// ════════════════════════════════════════════════════════════════════
// این رویداد بعد از نصب (و وقتی سرویس ورکر قدیمی از کار افتاد) اجرا
// می‌شود. کار اصلی:
//   1) پاک کردن حافظه‌های پنهان قدیمی (که نامشان با CACHE_NAME فعلی
//      یکی نیست) تا فضای دیسک اشغال نشود.
//   2) به‌دست گرفتن کنترل تمام صفحات باز (clients.claim).
//   3) پیام «بارگذاری دوباره» به تمام صفحات — تا کد جدید را بگیرند.
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...', CACHE_NAME);
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      console.log('[SW] Existing caches:', keys);
      // هر کش که نامش با نسخهٔ فعلی یکی نیست را پاک کن
      // 🔧 v289.122: کش تصاویر زمان‌اجرا (IMG_CACHE_NAME) جدا و ماندگار است
      await Promise.all(
        keys.filter(k => k !== CACHE_NAME && k !== IMG_CACHE_NAME).map(k => caches.delete(k))
      );
      // کنترل تمام صفحات باز را به‌دست بگیر
      await self.clients.claim();
      console.log('[SW] Activated & claimed clients');
      // ⚠️  مهم: به تمام صفحات باز پیام بده که خودشان را بارگذاری دوباره
      // کنند تا از استراتژی جدید fetch استفاده کنند. بدون این کار، صفحه
      // ممکن است تا بارگذاری بعدی روی رفتار قدیمی سرویس ورکر بماند.
      // 🔧 v289.122: با گارد ضدحلقه (۱۵s) — reload پشت‌سرهم در بوت/اختلال شبکه رخ ندهد
      try {
        const clientList = await clients.matchAll({ includeUncontrolled: true });
        console.log('[SW] Notifying ' + clientList.length + ' clients to reload');
        await swNotifyReload(CACHE_NAME, 'activate');
      } catch(e) {
        console.warn('[SW] Failed to notify clients:', e);
      }
      // 🔧 v184: به‌روزرسانی proactive کش — آخرین نسخهٔ HTML را در پس‌زمینه
      // دانلود و در کش ذخیره کن تا دفعهٔ بعد (حتی اگر کاربر آفلاین شود)
      // نسخهٔ تازه در دسترس باشد. این کار best-effort است — اگر شبکه شکست
      // بخورد، نادیده گرفته می‌شود.
      updateAppShellInBackground();
    })()
  );
});

// 🔧 v189: به‌روزرسانی سبک کش — اول فقط version.txt (~50 bytes) را چک کن.
// اگر نسخهٔ یکسان بود → دانلود کامل HTML (700KB+) را صرف‌نظر کن.
// فقط اگر نسخه فرق داشت → HTML کامل را دانلود و کش را به‌روزرسانی کن.
// این کار مصرف اینترنت را به شدت کاهش می‌دهد (50 bytes به‌جای 700KB هر ۲ دقیقه).
// 🔧 v289.122: تک‌پرواز + throttle + timeout — در بوت/تماس تلفنی/شبکهٔ ناپایدار
//   این تابع در پس‌زمینه گیر نمی‌کند و درخواست‌های تکراری روی هم انبار نمی‌شوند.
async function updateAppShellInBackground() {
  if (_swVersionCheckRunning) return;
  const _now = Date.now();
  if (_now - _swLastVersionCheckAt < 15000) return;
  _swLastVersionCheckAt = _now;
  _swVersionCheckRunning = true;
  try {
    const cache = await caches.open(CACHE_NAME);

    // 🔧 v189: Step 1 — فایل کوچک version.txt را از گیت‌هاب بگیر (~50 bytes)
    // 🔧 v289.122: timeout ۳ ثانیه + timeout خواندن بدنه
    const versionRes = await swFetchWithTimeout('./version.txt?_rc=1', { cache: 'no-store' }, SW_VERSION_TIMEOUT_MS);
    if (!versionRes || !versionRes.ok) {
      console.log('[SW] version.txt fetch failed — skipping update');
      return;
    }
    const freshVersion = (await swReadTextWithTimeout(versionRes, SW_VERSION_TIMEOUT_MS)).trim();
    if (!freshVersion) return;

    // 🔧 v189: Step 2 — نسخهٔ کش‌شده را از cache بخوان
    const cachedVersionReq = new Request('./version.txt');
    const cachedVersionRes = await cache.match(cachedVersionReq);
    let cachedVersion = '';
    if (cachedVersionRes) {
      try { cachedVersion = (await cachedVersionRes.text()).trim(); } catch(e) {}
    }

    // 🔧 v189: Step 3 — مقایسه — اگر یکسان بود، صرف‌نظر کن
    if (freshVersion === cachedVersion && cachedVersion !== '') {
      console.log('[SW] Same version (' + freshVersion + ') — skip full HTML download (saved ~700KB)');
      return;
    }

    // 🔧 v189: Step 4 — نسخه فرق داشت — HTML کامل را دانلود کن (timeout ۱۵s)
    console.log('[SW] New version detected: ' + freshVersion + ' (was: ' + (cachedVersion || 'none') + ') — downloading full HTML');
    const htmlRes = await swFetchWithTimeout('./speech-to-text-reminder.html', { cache: 'no-store' }, SW_HTML_UPDATE_TIMEOUT_MS);
    if (htmlRes && htmlRes.ok) {
      await cache.put(new Request('./speech-to-text-reminder.html'), htmlRes);
      // version.txt را هم در کش ذخیره کن
      try {
        const versionRes2 = await swFetchWithTimeout('./version.txt?_rc=1', { cache: 'no-store' }, SW_VERSION_TIMEOUT_MS);
        if (versionRes2 && versionRes2.ok) {
          await cache.put(cachedVersionReq, versionRes2);
        }
      } catch(eV2) {}
      console.log('[SW] Full HTML cached + version.txt updated to ' + freshVersion);

      // به تمام صفحات باز پیام بفرست تا خودکار رفرش شوند (با گارد ضدحلقه)
      await swNotifyReload(freshVersion, 'new_version_from_github');
    }

    // APP_SHELL的其他 فایل‌ها هم به‌روزرسانی کن (best-effort)
    // فقط فایل‌های same-origin — CDN فونت را نادیده بگیر
    const shellPromises = APP_SHELL.filter(url => !url.startsWith('http') && url !== './version.txt').map(async function(url) {
      try {
        const res = await swFetchWithTimeout(url, { cache: 'no-store' }, SW_SHELL_UPDATE_TIMEOUT_MS);
        if (res && res.ok) {
          await cache.put(new Request(url), res);
        }
      } catch(e) { /* best-effort — نادیده بگیر */ }
    });
    await Promise.all(shellPromises);
    console.log('[SW] Background app shell update done');
  } catch(e) {
    console.log('[SW] Background update skipped (offline or error):', e.message);
  } finally {
    _swVersionCheckRunning = false;
  }
}


// ════════════════════════════════════════════════════════════════════
// 🌐 بخش ۶: رویداد «fetch» — مدیریت تمام درخواست‌های شبکه
// ════════════════════════════════════════════════════════════════════
// هر بار که صفحه چیزی از اینترنت بخواهد (HTML، CSS، JS، تصویر، فونت)،
// این رویداد اجرا می‌شود. ما تصمیم می‌گیریم که:
//   - از حافظهٔ پنهان بخوانیم (سریع، آفلاین)
//   - از شبکه بخوانیم (تازه، همگام با گیت‌هاب)
//   - یا ترکیبی از هر دو
//
// استراتژی ما:
//   1) HTML  → «اول شبکه»: همیشه نسخهٔ تازه را از گیت‌هاب بگیر.
//              اگر اینترنت قطع است، از حافظهٔ پنهان استفاده کن.
//   2) فایل‌های ثابت (JS, CSS, تصاویر) → «اول حافظه»: سریع‌تر است.
//   3) فایل‌های خارجی (CDN فونت) → «اول قدیمی، سپس به‌روزرسانی».
//
// ⚠️  در نسخه‌های قدیمی، HTML «اول حافظه» بود که باعث می‌شد کاربر
//    همیشه کد قدیمی و باگ‌دار را ببیند. به همین دلیل تغییر کرد.
self.addEventListener('fetch', (event) => {
  // فقط درخواست‌های GET را مدیریت می‌کنیم (POST، PUT و ... دست‌نخورده)
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;

  // درخواست‌های غیر HTTP (مثل file:// یا chrome-extension://) را رد کن
  if (!url.protocol.startsWith('http')) return;

  // ──────────────────────────────────────────────────────────────────
  // 🚨 استثنای ۳ (v272 — BA-272): APIهای جستجوی رویدادها از SW عبور نمی‌کنند
  // ──────────────────────────────────────────────────────────────────
  // الزام کاربر: «هر گونه فیلتری برای جستجوی سایت را بردار؛ من داخل
  // ایرانم» — درخواست به api2.anten.ir و www.aparatsport.ir باید مستقیمِ
  // خالص باشد: بدون کش، بدون پاسخ از حافظه، بدون هیچ مداخلهٔ سرویس‌ورکر.
  // return بدون respondWith = رفتار پیش‌فرض مرورگر (رفتن به شبکه).
  // v273 — BA-273: واسطه‌های فقط-واکشیِ پشتیبان anten هم مستثنی شدند تا
  // پاسخ JSON آنها هرگز در کش SW کهنه نشود.
  // v274 — BA-274: واسطه‌های جدید زنجیره (cors.lol/codetabs) هم مستثنی.
  // v275 — BA-275: corsfix (اول زنجیرهٔ واسطه‌ها) هم مستثنی.
  // v276 — BA-276: API رسمی WST (اسنوکر) + صفحات formula1.com هم مستثنی
  // (رویدادهای جهانی — بدون کش SW، بدون مداخله).
  // v277 — BA-277: سرچ تنیس (s.livesport.services) + فید فلش‌اسکور
  // (global.flashscore.ninja) هم مستثنی — فید با هدر x-fsign است و
  // نباید پاسخش در SW کش/دستکاری شود.
  // v278 — BA-278: مسیر دوم تنیس (api.sofascore.com/app — بدون هدر) و
  // برنامهٔ رسمی F1 مسیر دوم (api.jolpi.ca — Ergast) هم مستثنی.
  // v279 — BA-279: cors-anywhere (herokuapp) مستثنی — مسیر دوم فید تنیس
  // (هدر x-fsign را فوروارد می‌کند). sofascore از لیست حذف شد (مرده).
  // v280 — BA-280: cors-anywhere از لیست حذف شد (دموی آن دیگر فعال نیست —
  // هر درخواست ۴۰۳ «See /corsdemo»؛ مسیر مرده)؛ تنیس حالا همان زنجیرهٔ
  // واسطهٔ آنتن (evRelayList) را می‌رود و هاست‌هایش همین‌جا مستثنی‌اند.
  // v281 — BA-281: دامنهٔ توابع Edge («/functions/v1/…» روی همان هاست
  // پروژه) هم مستثنی — invoke تابع ev-sync و REST آن نباید در کش بیفتد.
  if (url.hostname === 'api2.anten.ir' || url.hostname === 'www.aparatsport.ir' ||
      url.hostname === 'api.allorigins.win' || url.hostname === 'r.jina.ai' ||
      url.hostname === 'api.cors.lol' || url.hostname === 'api.codetabs.com' ||
      url.hostname === 'proxy.corsfix.com' ||
      url.hostname === 'tournaments.snooker.web.gc.wstservices.co.uk' ||
      url.hostname === 's.livesport.services' ||
      url.hostname === 'global.flashscore.ninja' ||
      url.hostname === 'api.jolpi.ca' ||
      url.hostname === 'www.formula1.com') return;
  // v281: آدرس توابع هر پروژهٔ Supabase (شکل <ref>.supabase.co) — بدون
  // کش/مداخله؛ درخواست جدول net_events از همان هاست هم این‌جا می‌گذرد.
  if (/(^|\.)supabase\.co$/i.test(url.hostname) && url.pathname.indexOf('/functions/v1/') === 0) return;

  // ──────────────────────────────────────────────────────────────────
  // 🚨 استثنای ۱: درخواست‌های بررسی اتصال (_rc=1)
  // ──────────────────────────────────────────────────────────────────
  // این پارامتر مخصوص بررسی «واقعی» اتصال اینترنت است. سرویس ورکر
  // باید حتماً به شبکه برود تا بفهمیم واقعاً آنلاین هستیم یا نه.
  // اگر از حافظهٔ پنهان بخوانیم، تشخیص آفلاین بودن خراب می‌شود.
  if (url.searchParams.has('_rc')) {
    event.respondWith(
      fetch(event.request).catch(() => new Response('offline', { status: 503, statusText: 'Offline' }))
    );
    return;
  }

  // ──────────────────────────────────────────────────────────────────
  // 🚨 استثنای ۲: درخواست‌های بررسی نسخه (?vcheck= یا ?fresh=)
  // ──────────────────────────────────────────────────────────────────
  // صفحه از این پارامترها استفاده می‌کند تا مطمئن شود در حال اجرای
  // آخرین نسخهٔ HTML است. باید حتماً از شبکه بخوانیم.
  if (url.searchParams.has('vcheck') || url.searchParams.has('fresh')) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then(res => {
          if (res && res.ok) {
            // نسخهٔ تازه را در حافظهٔ پنهان هم ذخیره کن (بدون کوئری استرینگ)
            const cleanUrl = new Request(url.pathname);
            const resClone = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(cleanUrl, resClone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(event.request).then(c => c || new Response('offline', { status: 503 })))
    );
    return;
  }

  // ──────────────────────────────────────────────────────────────────
  // تشخیص اینکه آیا این درخواست HTML است یا فایل ثابت
  // ──────────────────────────────────────────────────────────────────
  const acceptHeader = event.request.headers.get('accept') || '';
  const isHTMLRequest =
    event.request.mode === 'navigate' ||
    acceptHeader.includes('text/html') ||
    url.pathname.endsWith('.html') ||
    url.pathname === '/' ||
    url.pathname.endsWith('/');

  // ──────────────────────────────────────────────────────────────────
  // مسیر ۱: درخواست از همان دامنه (گیت‌هاب)
  // ──────────────────────────────────────────────────────────────────
  if (isSameOrigin) {
    if (isHTMLRequest) {
      // ─── HTML: «stale-while-revalidate» (v185) ───
      // 🔧 v185: استراتژی تغییر کرد — قبلاً «اول شبکه» بود (منتظر گیت‌هاب
      // می‌ماند)، اکنون «اول حافظه، سپس به‌روزرسانی پس‌زمینه» است.
      //
      // رفتار:
      //   ۱) اگر نسخهٔ کش‌شده موجود است → فوراً آن را بده (بدون انتظار شبکه).
      //      برنامه در میلی‌ثانیه بالا می‌آید — حتی اگر آفلاین باشد.
      //   ۲) در پس‌زمینه (بدون مسدود کردن صفحه)، آخرین نسخه را از گیت‌هاب
      //      بگیر. اگر با نسخهٔ کش‌شده فرق داشت، کش را به‌روزرسانی کن و
      //      پیام RELOAD_PLEASE به صفحه بفرست تا خودکار رفرش شود.
      //   ۳) اگر نسخهٔ کش‌شده موجود نیست (اولین بار) → از شبکه بخوان.
      //   ۴) اگر نه شبکه نه حافظه → صفحهٔ آفلاین نشان بده.
      //
      // این استراتژی مطابق درخواست کاربر است:
      // «اول برنامه در کش اجرا شود و منتظر تست اینترنت نشود. بعد که نسخهٔ
      //  آفلاین بالا آمد و به سرعت لود شد، حالا در پس‌زمینه اگر دسترسی به
      //  آخرین نسخه در گیت‌هاب پیدا کرد، آن را بصورت اتوماتیک رفرش کند.»
      // 🔧 v289.122: هنگام نبود شبکه/تماس تلفنی، پاسخ 503 «آفلاین» که خودش بعد از چند ثانیه دوباره تلاش می‌کند
      function swOfflinePage() {
        return new Response(
          '<!DOCTYPE html><html><head><meta charset="utf-8"><title>آفلاین</title>' +
          '<meta http-equiv="refresh" content="6">' +
          '<body style="font-family:Tahoma;direction:rtl;text-align:center;padding:50px;">' +
          '<h2>این صفحه آفلاین است</h2>' +
          '<p>برای دسترسی به این صفحه، ابتدا آن را در حالت آنلاین باز کنید تا کش شود.</p>' +
          '<p>صفحه اصلی برنامه <a href="./speech-to-text-reminder.html">اینجا</a></p>' +
          '</body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
      async function swFindHtmlInCache(req) {
        try {
          let c = await caches.match(req);
          if (c) return c;
          // 🔧 v289.122: آدرس با کوئری/فرگمنت (مثل ?source=pwa) هم باید از کش HTML بیاید
          c = await caches.match(req, { ignoreSearch: true });
          if (c) return c;
          // fallback: پوستهٔ برنامه (ریشه یا HTML اصلی) — همیشه یکی در کش نصب هست
          c = await caches.match('./speech-to-text-reminder.html', { ignoreSearch: true });
          if (c) return c;
          c = await caches.match('./', { ignoreSearch: true });
          if (c) return c;
          // آخرین تلاش: هر کش HTML موجود در CACHE_NAME
          try {
            const cache = await caches.open(CACHE_NAME);
            const keys = await cache.keys();
            for (let i = 0; i < keys.length; i++) {
              if (/\.html$/i.test(keys[i].url) || /\/$/.test(keys[i].url)) {
                const r = await cache.match(keys[i]);
                if (r) return r;
              }
            }
          } catch(eK) {}
        } catch(e) {}
        return null;
      }
      event.respondWith(
        (async () => {
          // ۱) فوراً از کش بخوان (اگر موجود است) — با fallback آدرس/پوسته
          const cached = await swFindHtmlInCache(event.request);
          if (cached) {
            // ۲) در پس‌زمینه، نسخهٔ جدید را چک کن (تک‌پرواز + throttle + timeout)
            event.waitUntil(updateAppShellInBackground());
            // کش را فوراً برگردان — بدون انتظار
            return cached;
          }
          // ۳) کش موجود نیست (اولین بار) — از شبکه بخوان، ولی حداکثر ۵ ثانیه
          //    (تماس تلفنی/شبکهٔ قطع: به‌جای انتظار نامحدود، سریع صفحهٔ آفلاین با تلاش مجدد)
          try {
            const res = await swFetchWithTimeout(event.request, { cache: 'no-cache' }, SW_NET_TIMEOUT_MS);
            if (res && (res.ok || res.type === 'opaque')) {
              try {
                const resClone = res.clone();
                const cache = await caches.open(CACHE_NAME);
                await cache.put(event.request, resClone);
              } catch(ePut) {}
            }
            return res;
          } catch(e) {
            // ۴) نه شبکه نه حافظه — صفحهٔ آفلاین سریع (با تلاش مجدد خودکار)
            const again = await swFindHtmlInCache(event.request).catch(() => null);
            return again || swOfflinePage();
          }
        })()
      );
    } else {
      // ─── فایل‌های ثابت: «اول حافظه» ───
      // اگر در حافظه هست، همان را بده (سریع‌تر). اگر نبود، از شبکه
      // بخوان و در حافظه ذخیره کن برای دفعهٔ بعد.
      event.respondWith(
        (async () => {
          let cached = await caches.match(event.request);
          if (!cached) { try { cached = await caches.match(event.request, { ignoreSearch: true }); } catch(eM) {} }
          if (cached) return cached;
          try {
            // 🔧 v289.122: timeout — فایل ثابت هرگز نامحدود معلق نمی‌ماند
            const res = await swFetchWithTimeout(event.request, {}, SW_NET_TIMEOUT_MS);
            if (res && res.ok) {
              try {
                const resClone = res.clone();
                const cache = await caches.open(CACHE_NAME);
                await cache.put(event.request, resClone);
              } catch(ePut) {}
            }
            return res;
          } catch(e) {
            return new Response('', { status: 504, statusText: 'Offline' });
          }
        })()
      );
    }
  } else {
    // ──────────────────────────────────────────────────────────────────
    // مسیر ۲: درخواست از دامنهٔ دیگر (CDN فونت)
    // ──────────────────────────────────────────────────────────────────
    // «قدیمی را بده، در پس‌زمینه به‌روزرسانی کن»: ابتدا نسخهٔ ذخیره‌شده
    // را بده تا صفحه سریع باز شود، سپس در پس‌زمینه نسخهٔ تازه را
    // دانلود و ذخیره کن برای دفعهٔ بعد.
    // 🔧 v289.122: تصاویر پوستر فیلم/سریال و عکس بازیکنان اسنوکر/تنیس از
    //   کش تصویر زمان‌اجرا (cache-first) — در تماس تلفنی/آفلاین از حافظهٔ گوشی.
    event.respondWith(
      (async () => {
        // مسیر ویژه: میزبان‌های تصویر → کش تصویر پایدار (IMG_CACHE_NAME)
        if (swIsImgHost(url.hostname)) {
          try {
            const imgCache = await caches.open(IMG_CACHE_NAME);
            const imgHit = await imgCache.match(event.request);
            if (imgHit) return imgHit;
            const imgRes = await swFetchWithTimeout(event.request, {}, SW_IMG_TIMEOUT_MS);
            if (imgRes && (imgRes.ok || imgRes.type === 'opaque')) {
              try { await swImgCachePut(imgCache, event.request, imgRes.clone()); } catch(eIP) {}
            }
            return imgRes;
          } catch(eImg) {
            try {
              const imgCache2 = await caches.open(IMG_CACHE_NAME);
              const imgHit2 = await imgCache2.match(event.request);
              if (imgHit2) return imgHit2;
            } catch(eI2) {}
            return new Response('', { status: 504, statusText: 'Offline' });
          }
        }
        const cached = await caches.match(event.request);
        try {
          // 🔧 v289.122: timeout برای منابع خارجی (فونت/CDN)
          const res = await swFetchWithTimeout(event.request, {}, SW_NET_TIMEOUT_MS);
          if (res && (res.ok || res.type === 'opaque')) {
            try {
              const resClone = res.clone();
              const cache = await caches.open(CACHE_NAME);
              await cache.put(event.request, resClone);
            } catch(ePut) {}
          }
          return res;
        } catch(e) {
          // آفلاین — اگر حافظه بود همان را بده، وگرنه پاسخ خالی
          return cached || new Response('', { status: 504, statusText: 'Offline' });
        }
      })()
    );
  }
});


// ════════════════════════════════════════════════════════════════════
// 🔔 بخش ۷: رویداد «push» — دریافت اعلان از سرور
// ════════════════════════════════════════════════════════════════════
// اگر سرور (در آینده) بخواهد اعلانی بفرستد، این رویداد اجرا می‌شود.
// در حال حاضر سرور فعال نیست، اما کد آماده است.
self.addEventListener('push', (event) => {
  console.log('[SW] Push received:', event.data);
  let data = {};
  if (event.data) {
    try { data = event.data.json(); }
    catch(e) { data = { body: event.data.text() }; }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'یادآور صوتی', {
      body: data.body || '',
      icon: 'icon-192.png',
      badge: 'icon-32.png',
      dir: 'rtl',           // راست‌چین (فارسی)
      lang: 'fa-IR',
      tag: data.tag || 'push-' + Date.now(),
      vibrate: [200, 100, 200],  // الگوی لرزش (در گوشی‌های پشتیبان)
      data: data.data || {}
    })
  );
});


// ════════════════════════════════════════════════════════════════════
// 👆 بخش ۸: رویداد «کلیک روی اعلان»
// ════════════════════════════════════════════════════════════════════
// وقتی کاربر روی یک اعلان کلیک می‌کند:
//   1) اگر برنامه باز است، آن را متمرکز (focus) کن.
//   2) اگر اعلان مربوط به یک یادآور خاص است (تگ با 'reminder-' شروع
//      می‌شود)، پیامی به صفحه بفرست تا آن یادآور باز/گسترش یابد.
//   3) اگر برنامه بسته است، آن را باز کن.
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.notification.tag);
  event.notification.close();
  event.waitUntil(
    (async () => {
      const clientList = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      let client = clientList.find(c => c.focused) || clientList[0];
      if (client) {
        await client.focus();
        // اگر تگ اعلان با 'reminder-' شروع شود، شناسهٔ یادآور را استخراج کن
        // و به صفحه بفرست تا آن را گسترش دهد (باز کند).
        const tag = event.notification.tag || '';
        if (tag.startsWith('reminder-')) {
          const id = tag.replace('reminder-', '');
          client.postMessage({ type: 'expand-reminder', id });
        }
      } else {
        // برنامه بسته است — آن را باز کن
        await clients.openWindow('./speech-to-text-reminder.html');
      }
    })()
  );
});


// ════════════════════════════════════════════════════════════════════
// ⏰ بخش ۹: همگام‌سازی پس‌زمینهٔ دوره‌ای (Periodic Background Sync)
// ════════════════════════════════════════════════════════════════════
// مرورگر (در کروم دسکتاپ/اندروید) هر چند ساعت یک‌بار سرویس ورکر را
// بیدار می‌کند تا یادآورها را بررسی کند و اعلان‌های لازم را بفرستد.
// این کار حتی وقتی برنامه بسته باشد هم انجام می‌شود.
self.addEventListener('periodicsync', (event) => {
  console.log('[SW] Periodic sync:', event.tag);
  if (event.tag === 'check-deadlines') {
    event.waitUntil(checkDeadlinesBackground());
  } else {
    // تگ ناشناخته — کاری نکن
  }
});


// ════════════════════════════════════════════════════════════════════
// 🔁 بخش ۱۰: همگام‌سازی پس‌زمینه (Background Sync) — برای زمان اتصال دوباره
// ════════════════════════════════════════════════════════════════════
// وقتی اینترنت قطع است و دوباره وصل می‌شود، این رویداد اجرا می‌شود.
// کاربرد: بررسی یادآورهایی که در مدت آفلاین بودن، سررسیدشان گذشته.
self.addEventListener('sync', (event) => {
  if (event.tag === 'check-deadlines-on-reconnect') {
    event.waitUntil(checkDeadlinesBackground());
  }
});


// ════════════════════════════════════════════════════════════════════
// 📨 بخش ۱۱: دریافت پیام از صفحهٔ HTML
// ════════════════════════════════════════════════════════════════════
// صفحهٔ HTML از طریق navigator.serviceWorker.controller.postMessage
// پیام‌هایی به این سرویس ورکر می‌فرستد. ما بر اساس «type» پیام،
// کار مناسب را انجام می‌دهیم.
self.addEventListener('message', (event) => {
  console.log('[SW] Message:', event.data);
  if (!event.data) return;
  switch (event.data.type) {
    // پیام «الان فعال شو» — وقتی نسخهٔ جدیدی منتظر فعال‌سازی است
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;

    // 🔧 v132: پیام «KEEPALIVE» — صفحهٔ HTML هر ۲۵ ثانیه این پیام را
    // می‌فرستد تا سرویس ورکر در حافظه زنده بماند و اعلان‌های سررسید
    // سریع‌تر ارسال شوند. هیچ کاری انجام نمی‌دهیم — فقط دریافت پیام
    // کافی است تا مرورگر تایمر بیکاری را صفر کند.
    // 🔧 v198: اگر recording=true بود، SW را با interval کوتاه زنده نگه دار
    case 'KEEPALIVE':
      console.log('[SW] Keepalive ping received at', event.data.ts, event.data.recording ? '(recording)' : '');
      // 🔧 v198: هنگام ضبط، در پس‌زمینه هم یادآورها را بررسی کن
      if (event.data.recording) {
        event.waitUntil(checkDeadlinesBackground());
      }
      break;

    // پیام «یادآورها را بررسی کن» — از طرف صفحه فراخوانی می‌شود
    // 🔧 v199: بعد از بررسی، نتیجه به صفحات گزارش می‌شود (SW_CHECK_RESULT)
    case 'CHECK_DEADLINES':
      event.waitUntil(
        checkDeadlinesBackground().then((sent) => {
          return self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then((cs) => {
            cs.forEach((c) => c.postMessage({ type: 'SW_CHECK_RESULT', sent: sent }));
          }).catch(() => {});
        })
      );
      break;

    // 🔧 v199: پیام «اعلان‌های دقیق را زمان‌بندی کن» — اگر مرورگر
    // Notification Triggers (TimestampTrigger) را پشتیبانی کند، برای هر
    // یادآور × آستانه یک اعلان دقیق در لحظهٔ آستانه ثبت می‌شود — حتی اگر
    // مرورگر کاملاً بسته باشد. در مرورگرهای بدون پشتیبانی، بی‌صدا رد می‌شود.
    case 'SCHEDULE_TRIGGERS':
      event.waitUntil(scheduleDeadlineTriggers());
      break;

    // 🔧 v184: پیام «کش را به‌روزرسانی کن» — صفحه HTML این پیام را
    // هنگام بارگذاری، هنگام بازگشت کاربر به برنامه (visibilitychange)،
    // و هر ۳۰ دقیقه می‌فرستد. SW در پس‌زمینه آخرین نسخهٔ HTML و
    // APP_SHELL را از گیت‌هاب دانلود و در کش ذخیره می‌کند.
    // این کار best-effort است — اگر آفلاین باشد، نادیده گرفته می‌شود.
    case 'UPDATE_CACHE':
      console.log('[SW] UPDATE_CACHE received — checking for latest version from GitHub');
      event.waitUntil(updateAppShellInBackground());
      break;

    // پیام «اعلان تست بفرست» — برای تست دستی
    case 'TRIGGER_TEST_NOTIFICATION':
      event.waitUntil(
        self.registration.showNotification('یادآور صوتی', {
          body: event.data.body || 'اعلان تست',
          icon: 'icon-192.png',
          badge: 'favicon-32.png',
          dir: 'rtl',
          lang: 'fa-IR',
          tag: 'test-' + Date.now()
        })
      );
      break;

    // پیام «تمام حافظه‌های پنهان را پاک کن» — وقتی اتصال از آفلاین
    // به آنلاین برمی‌گردد، صفحه این پیام را می‌فرستد تا کاربر حتماً
    // نسخهٔ تازهٔ گیت‌هاب را ببیند.
    case 'CLEAR_CACHE':
      event.waitUntil(
        (async () => {
          try {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
            console.log('[SW] All caches cleared:', keys.length, 'caches deleted');
            // به تمام صفحات اطلاع بده که حافظه پاک شد
            const clientList = await clients.matchAll({ includeUncontrolled: true });
            clientList.forEach(c => c.postMessage({ type: 'CACHE_CLEARED' }));
            console.log('[SW] Sent CACHE_CLEARED to', clientList.length, 'clients');
          } catch(e) {
            console.error('[SW] Cache clear failed:', e);
            // حتی در صورت شکست، به صفحات اطلاع بده تا بارگذاری دوباره کنند
            const clientList = await clients.matchAll({ includeUncontrolled: true });
            clientList.forEach(c => c.postMessage({ type: 'CACHE_CLEARED' }));
          }
        })()
      );
      break;
  }
});


// ════════════════════════════════════════════════════════════════════
// 🕐 بخش ۱۲: بررسی سررسیدها در پس‌زمینه
// ════════════════════════════════════════════════════════════════════
// این تابع از تمام یادآورها می‌گذرد و برای هر کدام که به سررسیدش
// نزدیک شده (یا گذشته)، یک اعلان می‌فرستد. اعلان‌های قبلاً ارسال‌شده
// را دوبار نمی‌فرستد (به‌ کمک STORE_NOTIF_LOG).

// سطوح زمانی برای اعلان: هر کدام فقط یک‌بار فرستاده می‌شوند.
// 🔧 v183: hardcoded NOTIF_THRESHOLDS حذف شد — قبلاً ۳ ساعت و ۱۵ دقیقه و سررسید
// به‌طور ثابت اینجا تعریف شده بود و بدون تنظیم کاربر زنگ می‌زد. اکنون SW
// تنظیمات کاربر را از IndexedDB (STORE_BACKUP با کلید 'notif_settings') می‌خواند
// و فقط همان زمان‌هایی که کاربر انتخاب کرده را در پس‌زمینه اعلان می‌فرستد.
// اگر کاربر تنظیماتی ذخیره نکرده یا enabled=false باشد، هیچ اعلانی فرستاده نمی‌شود.

// 🔧 v183: خواندن تنظیمات اعلان از IndexedDB
// 🔧 v199: ⚠️ رفع باگ مرگبار — این تابع `openIDB()` را صدا می‌زد که در SW
// وجود ندارد (نام درست `openDB()` است — همان که پایین بخش ۳ تعریف شده).
// ReferenceError در try/catch بلعیده می‌شد و تابع همیشه [] برمی‌گرداند —
// یعنی از v183 تا v198 سرویس‌ورکر هرگز تنظیمات کاربر را نمی‌خواند و
// هیچ اعلان پس‌زمینه‌ای نمی‌فرستاد (ریشهٔ اصلی شکایت «نوتیف‌ها عمل نمی‌کند»).
async function getNotifThresholdsFromIDB() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_BACKUP], 'readonly');
      const req = tx.objectStore(STORE_BACKUP).get('notif_settings');
      req.onsuccess = () => {
        const settings = req.result;
        if (!settings || !settings.enabled || !settings.times || settings.times.length === 0) {
          resolve([]);
          return;
        }
        // تبدیل تنظیمات کاربر به فرمت thresholds (بدون repeat — v181)
        resolve(settings.times.map(function(t) {
          return { minutes: t.minutes, key: t.key, label: t.label };
        }));
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => { try { db.close(); } catch(e) {} };
    });
  } catch(e) {
    console.warn('[SW] Failed to read notif settings from IDB:', e);
    return [];
  }
}

// 🔧 v199: تشخیص پشتیبانی Notification Triggers (TimestampTrigger)
// این API فقط در برخی مرورگرهای Chromium فعال است (معمولاً با فلگ).
// اگر پشتیبانی نشود، برنامه از مکانیزم‌های دیگر (KEEPALIVE، sync،
// بازبینی دوره‌ای) استفاده می‌کند — تابع بی‌خطر است و هرگز خطا نمی‌دهد.
function supportsNotifTriggers() {
  try {
    if (typeof self.TimestampTrigger !== 'function') return false;
    if (!self.Notification || !('showTrigger' in self.Notification.prototype)) return false;
    return true;
  } catch(e) { return false; }
}

// 🔧 v199: زمان‌بندی اعلان‌های دقیق (در لحظهٔ آستانه) برای همهٔ یادآورهای فعال
// برای هر (یادآور × آستانه) که هنوز ارسال نشده و در آینده است، یک اعلان
// با showTrigger ثبت می‌شود. تگ هر زمان‌بندی شامل timestamp است تا وقتی
// کاربر سررسید/تنظیمات را عوض کرد، زمان‌بندی‌های کهنه خودکار بسته شوند.
async function scheduleDeadlineTriggers() {
  if (!supportsNotifTriggers()) return; // بی‌صدا — مرورگر پشتیبانی نمی‌کند
  try {
    const thresholds = await getNotifThresholdsFromIDB();
    if (thresholds.length === 0) return;
    const reminders = await idbGetAll(STORE_REMINDERS);
    const notifLogEntries = await idbGetAll(STORE_NOTIF_LOG);
    const sentSet = new Set(notifLogEntries.map(e => e.key));
    const now = Date.now();

    // زمان‌بندی‌های مطلوب — tag → { ts, title, options }
    const wanted = new Map();
    for (const item of reminders) {
      if (item.done) continue;
      if (item.cancelled == true) continue;
      const deadlineMs = new Date(item.deadline).getTime();
      if (isNaN(deadlineMs)) continue;
      for (const t of thresholds) {
        const triggerMs = t.minutes * 60 * 1000;
        const ts = deadlineMs - triggerMs;
        if (ts <= now) continue; // گذشته — با چک معمولی اداره می‌شود
        const notifKey = `${item.id}_${t.key}`;
        if (sentSet.has(notifKey)) continue; // قبلاً فرستاده شده
        const text = item.text.length > 40 ? item.text.substring(0, 40) + '...' : item.text;
        const tag = 'trig-' + notifKey + '-' + ts;
        wanted.set(tag, {
          ts: ts,
          title: `${t.label} تا سررسید: ${text}`,
          options: {
            body: 'یادآور شما نزدیک سررسید است',
            icon: 'icon-192.png',
            badge: 'favicon-32.png',
            dir: 'rtl',
            lang: 'fa-IR',
            tag: tag,
            requireInteraction: true,
            vibrate: [300, 100, 300, 100, 300],
            silent: false,
            data: { itemId: item.id }
          }
        });
      }
    }

    // موجودی فعلی — شامل اعلان‌های هنوز-زمان‌بندی‌نشده (triggered)
    let existing = [];
    try {
      existing = await self.registration.getNotifications({ includeTriggered: true });
    } catch(e) {
      try { existing = await self.registration.getNotifications(); } catch(e2) {}
    }
    const existingTags = new Set(existing.map(n => n.tag || ''));

    // بستن زمان‌بندی‌های کهنه (تسک حذف/انجام/ویرایش شده یا آستانه عوض شده)
    for (const n of existing) {
      if (n.tag && n.tag.indexOf('trig-') === 0 && !wanted.has(n.tag)) {
        try { n.close(); } catch(e) {}
      }
    }

    // ثبت زمان‌بندی‌های جدید
    let scheduled = 0;
    for (const [tag, sched] of wanted) {
      if (existingTags.has(tag)) continue; // قبلاً ثبت شده
      try {
        const opts = Object.assign({}, sched.options);
        opts.showTrigger = new TimestampTrigger(sched.ts);
        await self.registration.showNotification(sched.title, opts);
        scheduled++;
      } catch(e) {
        // بعضی نسخه‌ها showTrigger را قبول نمی‌کنند — کل زمان‌بندی را رها کن
        console.warn('[SW] Trigger scheduling failed:', e.message);
        return;
      }
    }
    if (scheduled > 0) console.log('[SW] Scheduled', scheduled, 'timestamp triggers');
  } catch(e) {
    console.warn('[SW] scheduleDeadlineTriggers failed:', e);
  }
}

async function checkDeadlinesBackground() {
  try {
    // ۱) تمام یادآورها و تاریخچهٔ اعلان‌ها را از پایگاه داده بخوان
    const reminders = await idbGetAll(STORE_REMINDERS);
    const notifLogEntries = await idbGetAll(STORE_NOTIF_LOG);
    const sentSet = new Set(notifLogEntries.map(e => e.key));
    const now = Date.now();

    // 🔧 v183: thresholds را از تنظیمات کاربر (IndexedDB) بخوان — نه hardcoded
    const thresholds = await getNotifThresholdsFromIDB();
    if (thresholds.length === 0) {
      // کاربر تنظیماتی ذخیره نکرده یا enabled=false — هیچ اعلانی نفرست
      console.log('[SW] No notif settings found (user has not configured notifications) — skipping background check');
      return 0;
    }

    console.log(`[SW] Background check: ${reminders.length} reminders, ${thresholds.length} thresholds, ${sentSet.size} sent notifs`);

    // 🔧 v200: تگ‌های اعلان‌های در حال نمایش — یک‌بار خوانده می‌شود + prefix-match.
    // قبلاً getNotifications({tag:'trig-'+key}) هرگز match نمی‌شد چون تگ واقعی
    // تریگرها پسوند ts دارد ('trig-...-ts').
    let shownTags = [];
    try {
      shownTags = (await self.registration.getNotifications()).map(n => n.tag || '');
    } catch(e) { /* getNotifications همه‌جا نیست — نادیده بگیر */ }

    let notificationsSent = 0;

    // 🔧 v284.0 — الزام کاربر: «اگر برنامه باز شد و چند تسک زمان اعلان‌شان
    // فرا رسیده بود یک اعلان برای همه کافی است». اول همهٔ موارد سررسیده جمع
    // می‌شوند؛ بعد فقط «یک» اعلان (تکی یا تجمیعی) فرستاده می‌شود.
    const _fa = (n) => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
    const dueList = [];

    // ۲) روی هر یادآور و هر سطح زمانی بگذر — فقط جمع‌آوری
    for (const item of reminders) {
      if (item.done) continue;
      if (item.cancelled == true) continue;
      const deadlineMs = new Date(item.deadline).getTime();
      if (isNaN(deadlineMs)) continue;
      const remaining = deadlineMs - now;

      for (const t of thresholds) {
        const triggerMs = t.minutes * 60 * 1000;
        const notifKey = `${item.id}_${t.key}`;
        if (sentSet.has(notifKey)) continue;
        try {
          if (shownTags.some(tag => tag.indexOf('trig-' + notifKey) === 0)) {
            await idbPut(STORE_NOTIF_LOG, { key: notifKey, ts: now });
            sentSet.add(notifKey);
            continue;
          }
        } catch(e) { /* نادیده بگیر */ }
        if (remaining <= triggerMs && remaining > triggerMs - 24 * 60 * 60 * 1000) {
          dueList.push({
            item: item, t: t, notifKey: notifKey,
            isOverdue: remaining <= 0,
            text: item.text.length > 40 ? item.text.substring(0, 40) + '...' : item.text
          });
        }
      }
    }

    if (dueList.length > 0) {
      const _line = d => (d.isOverdue ? '⚠️ ' : '🔔 ') + d.text;
      let title, body, tag;
      if (dueList.length === 1) {
        const d = dueList[0];
        title = d.isOverdue ? `⚠️ سررسید گذشته: ${d.text}` : `${d.t.label} تا سررسید: ${d.text}`;
        body = d.isOverdue ? 'زمان انجام این یادآور گذشته است. همین حالا بررسی کنید.' : 'یادآور شما نزدیک سررسید است';
        tag = `reminder-${d.item.id}`;
      } else {
        const N = dueList.length;
        const _over = dueList.filter(d => d.isOverdue).length;
        title = `⏰ ${_fa(N)} یادآور نیاز به توجه دارد` + (_over ? ` (${_fa(_over)} گذشته)` : '');
        const lines = dueList.slice(0, 5).map(_line);
        if (N > 5) lines.push(`و ${_fa(N - 5)} مورد دیگر…`);
        body = lines.join('\n');
        tag = 'reminder-batch';
      }
      const notifOptions = {
        body: body,
        icon: 'icon-192.png',
        badge: 'favicon-32.png',
        dir: 'rtl',
        lang: 'fa-IR',
        tag: tag,
        // 🔧 v140: الگوی لرزش قوی + requireInteraction تا کاربر اعلان را ببیند
        vibrate: [300, 100, 300, 100, 300, 100, 300, 100, 300, 100, 300],
        requireInteraction: true,
        silent: false
      };
      try {
        await self.registration.showNotification(title, notifOptions);
        // کلیدهای همهٔ موارد بلافاصله ثبت شوند — دیگر هیچ چکی دوباره نفرستد
        for (const d of dueList) {
          await idbPut(STORE_NOTIF_LOG, { key: d.notifKey, ts: now });
          sentSet.add(d.notifKey);
        }
        notificationsSent++;
        console.log('[SW] Notification sent (' + (dueList.length === 1 ? 'single' : 'batched ' + dueList.length) + ')');
        // فقط یک‌بار پیام صدا به صفحه — حتی برای تجمیعی
        try {
          const clientList = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
          clientList.forEach(c => c.postMessage({
            type: 'PLAY_NOTIFICATION_SOUND',
            title: title,
            body: body,
            itemId: dueList[0].item.id,
            threshold: dueList[0].t.key
          }));
        } catch(e) {}
      } catch(e) {
        console.error('[SW] Failed to show notification:', e);
      }
    }

    // ۳) پاک‌سازی: ردیف‌های تاریخچهٔ قدیمی‌تر از ۳۰ روز را حذف کن
    const cutoff = now - 30 * 24 * 60 * 60 * 1000;
    const oldEntries = notifLogEntries.filter(e => e.ts < cutoff);
    for (const e of oldEntries) {
      await idbDelete(STORE_NOTIF_LOG, e.key);
    }

    console.log(`[SW] Background check done. Sent ${notificationsSent} notifications.`);
    return notificationsSent;
  } catch(e) {
    console.error('[SW] Background check failed:', e);
    return 0;
  }
}

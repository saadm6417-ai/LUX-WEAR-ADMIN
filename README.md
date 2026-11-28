# LUX WEAR — Admin PWA

مستودع مستقل لتطبيق إدارة LUX WEAR. تم نقل ملفات لوحة الإدارة الحالية من فرع `integration/dashboard-survey-connect` مع الحفاظ على واجهتها ومنطقها، وإضافة دعم التثبيت كتطبيق ويب (PWA) على الهواتف.

## الملفات
- `admin-login.html` و`admin-dashboard.html`: صفحات الإدارة الأصلية.
- `luxwear-supabase.js` و`luxwear-login.js` و`luxwear-dashboard.js`: منطق تسجيل الدخول ولوحة الإدارة.
- `manifest.webmanifest` و`service-worker.js`: دعم التثبيت والتخزين المؤقت للملفات.
- `icons/luxwear-icon.svg`: أيقونة مبنية من نفس شعار LUX WEAR المضمّن في التصميم الأصلي.

## النشر على GitHub Pages
1. افتح Settings ثم Pages.
2. اختر Deploy from a branch.
3. اختر الفرع main والمجلد /(root)، ثم Save.
4. رابط التطبيق:
   `https://saadm6417-ai.github.io/LUX-WEAR-ADMIN/`

## إعداد Supabase بعد النشر
أضف رابط صفحة الدخول المنشور إلى Authentication → URL Configuration ضمن Redirect URLs، واضبط Site URL على رابط الموقع بعد التأكد من النشر. لا تضع service_role key في ملفات المتصفح؛ يستخدم التطبيق مفتاح publishable العام فقط.

## التثبيت على Android
افتح رابط التطبيق في Chrome ثم قائمة المتصفح واختر Install app أو Add to Home screen. يمكن أيضًا بناء حزمة Android التجريبية من GitHub Actions.

## التثبيت على iPhone وiPad
1. افتح Safari على الجهاز، وادخل إلى رابط التطبيق أعلاه.
2. اضغط زر المشاركة (Share).
3. اختر Add to Home Screen (إضافة إلى الشاشة الرئيسية).
4. اترك خيار Open as Web App مفعّلًا إن ظهر، ثم اضغط Add.
5. افتح أيقونة LUX WEAR الجديدة من الشاشة الرئيسية.

ملاحظة: تثبيت Safari يفتح لوحة الإدارة كتطبيق ويب مستقل على iPhone/iPad، ويستخدم نفس الحساب والبيانات. يلزم اتصال بالإنترنت لتسجيل الدخول وعمليات Supabase. لا يتطلب هذا الأسلوب حساب Apple Developer أو نشرًا على App Store. أما إصدار تطبيق iOS أصلي قابل للنشر على App Store فيحتاج مشروع iOS وتوقيعًا وشهادة توزيع وحساب Apple Developer.

## تنبيه
التخزين المؤقت يتيح فتح هيكل التطبيق والملفات المحمّلة سابقًا، ولا يخزّن بيانات العملاء أو جلسات الدخول دون اتصال.

# LUX WEAR — Admin PWA

مستودع مستقل لتطبيق إدارة LUX WEAR. تم نقل ملفات لوحة الإدارة الحالية من فرع `integration/dashboard-survey-connect` مع الحفاظ على واجهتها ومنطقها، وإضافة إعدادات PWA.

## الملفات
- `admin-login.html` و`admin-dashboard.html`: صفحات الإدارة الأصلية.
- `luxwear-supabase.js` و`luxwear-login.js` و`luxwear-dashboard.js`: منطق تسجيل الدخول ولوحة الإدارة.
- `manifest.webmanifest` و`service-worker.js`: دعم التثبيت والعمل مع اتصال متقطع.
- `icons/luxwear-icon.svg`: أيقونة مبنية من نفس شعار LUX WEAR المضمّن في التصميم الأصلي.

## النشر على GitHub Pages
1. افتح Settings ثم Pages.
2. اختر Deploy from a branch.
3. اختر الفرع main والمجلد /(root)، ثم Save.
4. بعد اكتمال النشر سيكون رابط الموقع عادة:
   `https://saadm6417-ai.github.io/LUX-WEAR-ADMIN/`

## إعداد Supabase بعد النشر
أضف رابط صفحة الدخول المنشور إلى Authentication → URL Configuration ضمن Redirect URLs، واضبط Site URL على رابط الموقع بعد التأكد من النشر. لا تضع service_role key في ملفات المتصفح؛ يستخدم التطبيق مفتاح publishable العام فقط.

## التثبيت على الهاتف
افتح رابط الموقع في Chrome ثم قائمة المتصفح واختر Install app أو Add to Home screen. يدعم المشروع تجهيز حزمة Android عبر Trusted Web Activity / PWABuilder بعد اعتماد رابط النشر ومعرّف الحزمة وتوقيع Android. ملف APK موقّع غير مرفق في هذه المرحلة لأن ذلك يتطلب إعداد هوية الحزمة ومفتاح توقيع Android.

## تنبيه
يحتاج تسجيل الدخول وعمليات Supabase إلى اتصال بالإنترنت. التخزين المؤقت يتيح فتح هيكل التطبيق والملفات المحمّلة سابقًا، ولا يخزّن بيانات العملاء أو جلسات الدخول دون اتصال.

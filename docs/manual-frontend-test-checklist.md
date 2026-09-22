# قائمة الاختبار اليدوي للواجهة — BONYAN

## التحضير

1. شغّل backend وfrontend حسب الأوامر في README.
2. استخدم بيانات محلية فقط. يمكن إنشاء بيانات العرض الموجودة دون حذف أي بيانات عبر: `cd backend && php artisan db:seed --class=DemoDataSeeder`.
3. افتح `http://localhost:5173/login` وسجّل الدخول بحساب محلي تم إنشاؤه أو سجّل حسابًا جديدًا. لا تستخدم هذه العملية في production.

## Office Admin

1. سجّل الدخول بحساب Office؛ المتوقع الانتقال إلى `/office/dashboard` وعدم ظهور عناصر engineer/admin.
2. افتح المشاريع والطلبات والفريق والعملاء؛ المتوقع ظهور بيانات API أو حالة فارغة واضحة.
3. جرّب calendar وdocuments وmessages وsettings؛ المتوقع حفظ الطلب أو ظهور تحقق 422 واضح.

## Office Engineer

1. سجّل دخول مهندس مرتبط بمكتب؛ المتوقع `/engineer/office/dashboard`.
2. افتح مشروعًا مكلّفًا ثم task؛ حدّث الحالة والتقدم ثم أعد تحميل الصفحة؛ المتوقع بقاء القيمة.
3. افتح messages/documents/settings؛ المتوقع منع IDs غير المصرح بها برسالة أو 404 آمنة.

## Independent Engineer

1. سجّل دخول مهندس مستقل؛ المتوقع `/engineer/independent/dashboard`.
2. عدّل profile/availability وأنشئ portfolio؛ أعد التحميل وتأكد من الحفظ.
3. أرسل verification؛ المتوقع `submitted` ولا يظهر badge اعتماد قبل الموافقة.
4. أنشئ proposal بحساب verified فقط؛ المتوقع رفض غير verified.
5. افتح مشروع عقد مقبول، حدّث progress، ثم تحقق من activity.
6. راجع contract وfinancial وأنشئ invoice واحدًا للعقد؛ المتوقع رفض التكرار.

## Client

1. سجّل دخول Client؛ المتوقع `/client/dashboard`.
2. أنشئ project/request وتحقق من validation ثم افتح التفاصيل.
3. اختبر messages، documents، support، notifications، profile/settings/security؛ المتوقع ظهور أخطاء التحقق وعدم فقدان session.

## فحص الاستجابة

اختبر الصفحات عند 1440px و1024px و768px و390px. لا يجوز أن يظهر overflow أفقي للصفحة؛ الجداول فقط قد تستخدم scroll داخليًا. استخدم Tab للتأكد من وصول keyboard إلى الأزرار والحقول.

# قضية شيكوريل 1927 — لعبة تحقيق

مشروع CET214 Web Programming — Project 3 "Mystery Case Quiz".
لعبة تحقيق مستوحاة من مقتل سولومون شيكوريل في فيلته بالجيزة (4 مارس 1927).
اللاعب هو المحقق «كمال الأنصاري أفندي»، مساعد محمود فهمي القيسي باشا.

## اللعبة في سطرين
1. **الفيلا (مسرح الجريمة):** أول مهمة تقفل الجرامافون، وتاني مهمة تكلم العسكري (بيعظّم سلام ويمشي). بعدها بتلم 6 أدلة (حاجات بتفحصها + شاهدين: المحقق بيسأل وهما بيردوا). خريطة صغيرة فوق بتوريك مكانك والخطوة الجاية. في أول اللعبة شاشة «هتعمل إيه؟» فيها الخطوات وقاموس الكلمات القديمة (زرار ❓).
2. **قسم الجيزة (أوضة التحقيق):** الشاويش حسنين بيعظّم سلام وبيجيبلك المتهمين. 4 متهمين بالترتيب: خريستو، موراماركو، يوسف بشارة، جاكويل. كل واحد بيقول رواية واحدة. لو بيكدب: «خدوه على الحجز» وتختار الدليل اللي بيكدّبه، والعسكري بياخده. لو صادق: «سيبوه يمشي». الغلط بيخصم 30 ثانية.
3. بعدها الاتهام: مين اللي مسك السكينة؟ والنهاية مفتوحة.

## التشغيل بضغطة واحدة
دبل كليك على:
```
start.bat
```
بيدوّر على PHP، يتأكد إن MySQL شغال، يعمل Import للداتابيز لو مش موجودة، ويفتح اللعبة على:
```
http://localhost:8000/
http://localhost:8000/admin/
```
باسورد MySQL بيتكتب مرة واحدة في:
```
includes/config.php
```
لإعادة الداتابيز من الأول (بيمسح النتايج المحفوظة):
```
php tools/setup_db.php --reset
```

## التشغيل (XAMPP)

1. انسخ فولدر المشروع لـ:
   ```
   C:\xampp\htdocs\cicurel-game
   ```
2. شغّل Apache و MySQL من XAMPP.
3. من phpMyAdmin اعمل Import للملفين بالترتيب:
   ```
   database/schema.sql
   database/seed.sql
   ```
4. لو باسورد MySQL مش فاضي، عدّله في:
   ```
   includes/config.php
   ```
5. افتح:
   ```
   http://localhost/cicurel-game/
   http://localhost/cicurel-game/admin/
   ```
   حساب الأدمن الافتراضي (غيّره بعد أول دخول):
   ```
   admin / cicurel1927
   ```

### بعد أي تعديل في كلاسات Tailwind (tw:)
```
npm install
npm run build:css
```

### توليد الأصوات (Gemini TTS)
```
set GEMINI_API_KEY=your_key_here
python tools/generate_voices.py
```
- الجمل وأصوات الشخصيات في `assets/audio/voices/voices.json` (جمل قليلة بس عشان الحد المجاني).
- كل شخصية ليها صوت **مصري أصلي** من مكتبة أصوات Gemini (`ar-eg-...`)، والطليان أصوات إيطالية (`it-it-...`) بيقولوا الكلام العربي فتطلع اللكنة طبيعية.
- الـ `style` بيقول «إزاي» تتقال الجملة بس (خايف، بسرعة...)، مش اللهجة.
- بعد كل جملة موديل Gemini تاني بيسمعها ويتأكد من الكلام واللهجة، ولو وحشة بيعيدها (لحد 3 مرات). التقرير في `check_report.json`.
- الملفات بتتحفظ `mp3`. لو عايز تعيد جملة: `python tools/generate_voices.py kaissi_01`
- اللعبة بتشتغل عادي لو ملف صوت ناقص (الترجمة بتظهر بس).

### الجو والصوت
- صوت توتر واطي (drone) وساعة حيطة بتتك، معمولين بالكود.
- الجرامافون في الصالة: كورس «أهو ده اللي صار» (سيد درويش) بفلتر أسطوانة قديمة، في `assets/audio/music/gramophone.mp3`. ساكت برة البيت، واطي جوه، وبيعلى لما تقرب منه (4 متر)، وبيسكت وقت الكلام. تدوس E عليه يسكت، ومبيشتغلش تاني طول اللعبة.
- الانترو بالليل (ليلة الجريمة)، والتحقيق الصبح بنور النهار.

## هيكل الفولدرات

```
index.html            صفحة اللعبة
case-file.html        ملف القضية الحقيقي + المصادر + التنويه
css/                  layers.css, tailwind.css (مبني), style.css
src/                  tailwind.input.css (مصدر Tailwind)
js/                   main.js, ui.js, api.js, story.js, dialogue.js, audio.js, intro.js, minimap.js
js/game/              engine.js, player.js, people.js, world.js, villa.js, station.js
js/3d/                furniture.js, materials.js
api/                  PHP endpoints بترجع JSON
includes/             connect.php (PDO), api_helpers.php
admin/                لوحة الأدمن (CRUD)
database/             schema.sql, seed.sql
assets/               fonts, vendor (Bootstrap, Three.js), models, textures, audio
tools/                generate_voices.py
```

## شرح الملفات بالعربي

### قاعدة البيانات
- `schema.sql`: الجداول: الأدلة `clues`، أسئلة التحقيق `questions` (متهم + روايته + هل بيكدب + الدليل الصح)، التناقضات `contradictions`، الرتب `ranks`، النتايج `results`، الأدمن `admins`.
- `seed.sql`: بيانات القصة: 7 أدلة، 4 متهمين، 4 تناقضات، 4 رتب، وحساب أدمن.

### الـ Backend (PHP + PDO)
- `includes/config.php`: إعدادات الداتابيز (host, port, user, password) في مكان واحد.
- `includes/connect.php`: الاتصال بالداتابيز بنفس أسلوب Lab10 (PDO + try/catch).
- `start.bat` + `tools/setup_db.php` + `tools/server.js`: تشغيل اللعبة بضغطة واحدة (MariaDB المحمولة + سيرفر محلي).
- `includes/api_helpers.php`: دوال مشتركة: الـ session، إرسال JSON، حساب الوقت الباقي (15 دقيقة، والغلط بيخصم 30 ثانية).
- `api/start_game.php`: يبدأ جولة جديدة ويسجل وقت البداية في الـ session.
- `api/get_case.php`: يرجع الأدلة وروايات المتهمين **من غير الإجابات** (عشان محدش يغش من الـ DevTools).
- `api/check_answer.php`: يصحح حركة اللاعب على السيرفر (حجز بدليل أو سيبه يمشي)، ويرجع رد المتهم والدليل الجديد لو فيه.
- `api/save_result.php`: يحسب السكور والرتبة على السيرفر ويحفظ النتيجة.
- `api/leaderboard.php`: أعلى 10 نتايج.
- `api/pause_game.php`: زرار الإيقاف (⏸ أو P): بيوقف الساعة على السيرفر كمان، عشان الوقت مايتحسبش وإنت واقف.

### الـ Frontend
- `index.html`: 3 شاشات (البداية، اللعب، النهاية): شاشة اللعب = عالم 3D مالي الشاشة وفوقه الـ HUD (التايمر، السكور، شريط الأدلة، «المطلوب دلوقتي») والـ Modals.
- `css/layers.css`: يحط Bootstrap في `@layer` عشان مايتخانقش مع Tailwind.
- `src/tailwind.input.css`: Tailwind بـ prefix `tw:` (حل مشكلة «ماينفعش الاتنين في صفحة واحدة» من Lecture 06).
- `css/style.css`: شكل ملف القضية، الـ HUD، الحوار، الانترو، أزرار الموبايل.
- `js/api.js`: كل طلبات `fetch` بـ async/await في مكان واحد.
- `js/main.js`: «المخ»: الـ state، التايمر، الضغط على E (فحص/كلام/أوتومبيل)، لم الأدلة، أوضة التحقيق (الأسئلة من MySQL)، الاتهام.
- `js/dialogue.js`: الحوار وش لوش: اسم اللي بيتكلم + كلامه + أزرار اللاعب، وعلامة صوت بتتحرك مع الكلام (الشخصية نفسها واقفة قدامك 3D).
- `js/story.js`: الكلام الثابت: الانترو، القيسي باشا، جملة كل شاهد، ملاحظات المحقق، تعريف كل متهم، سبب دخوله الحجز، والنهاية.
- `js/ui.js`: دوال الرسم فقط (render) — بتستخدم `textContent` دايمًا للأمان.
- `js/audio.js`: المؤثرات بالـ Web Audio (تليفون، ساعة حيطة، صوت توتر، دقات قلب) وتشغيل أصوات الشخصيات.
- `js/intro.js`: الانترو السينمائي (حوالي دقيقة) جوه الفيلا الـ 3D.
- `js/minimap.js`: الخريطة الصغيرة على `<canvas>`: الأوض، مكانك (السهم)، والخطوة الجاية (دايرة صفرا).

### الـ 3D (Three.js)
- `js/game/engine.js`: الـ renderer، الإضاءة (نهار للتحقيق، وليل للانترو) + كشاف المحقق، تحميل المستوى، «اضغط E» (Raycaster).
- `js/game/player.js`: المشي First-person: W A S D + الماوس، وعلى الموبايل جويستك، والتصادم مع الحيطان.
- `js/game/people.js`: الشخصيات 3D المتحركة (موديلات CC0) بلبس ولون وطربوش/عمة/كاب لكل واحد.
- `js/game/world.js`: أدوات بناء المستوى: أرضية، حيطة بباب، نور، يافطة.
- `js/game/villa.js`: الفيلا كاملة (5 أوض + صالة + جنينة + باب) وأماكن الأدلة.
- `js/game/station.js`: أوضة التحقيق في قسم الجيزة: ترابيزة ولمبة متعلقة والمتهم قدامك.
- `js/3d/furniture.js` و `materials.js`: الأثاث والخامات (خشب، بلاط، ورق حيطان، سجاد).

### الأدمن
- `admin/auth.php`: الـ session، حماية CSRF، `e()` = `htmlspecialchars`.
- `admin/login.php`: `password_verify` + `session_regenerate_id`.
- `admin/questions.php` و `question_form.php`: عرض/إضافة/تعديل/مسح أسئلة التحقيق (المتهم، روايته، بيكدب ولا لأ، الدليل الصح).
- `admin/results.php`: نتايج اللاعبين.

## ربط الملفات ببعض
```
index.html -> js/main.js -> js/api.js -> api/*.php -> includes/connect.php -> MySQL
                         -> js/ui.js (DOM)
                         -> js/dialogue.js (الحوار) + js/story.js (الكلام)
                         -> js/game/engine.js -> player.js, people.js, villa.js, station.js -> world.js, furniture.js
                         -> js/audio.js, js/intro.js
```

## الأمان
- Prepared statements في كل الاستعلامات.
- `htmlspecialchars` على كل output في PHP، و`textContent` في JS.
- الإجابات الصح والسكور بيتحسبوا على السيرفر بس.
- CSRF token في كل فورم في الأدمن، والمسح بـ POST فقط.

## الحقوق
- Bootstrap (MIT)، Three.js (MIT)، Tailwind CSS (MIT).
- خطوط Amiri و Aref Ruqaa (SIL OFL).
- موديل الكرسي: Wayfair (CC-BY 4.0) من glTF Sample Assets — موديل الفانوس: Microsoft (CC0).
- Textures: من أمثلة Three.js.
- الشخصيات 3D: Quaternius «Ultimate Modular Men/Women» (CC0).
- الأصوات: Google Gemini TTS (أصوات مصرية ar-EG).
- المصادر التاريخية في `case-file.html`.

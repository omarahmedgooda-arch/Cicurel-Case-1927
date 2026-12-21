<div align="center">

# 🕵️ قضية شيكوريل 1927
### The Cicurel Case 1927 — a 3D detective investigation game

**ليلة 4 مارس 1927، الجيزة.** سولومون شيكوريل، صاحب أشهر محلات في القاهرة، اتقتل في فيلته في شارع الرماحة.
الخزنة الجديدة كانت جاية بكرة... والحكمدار هيقفل الملف قريب.
إنت المحقق **كمال الأنصاري أفندي**، ومعاك 15 دقيقة.

![HTML5](https://img.shields.io/badge/HTML5-semantic-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/Bootstrap_5_+_Tailwind-responsive-7952B3?logo=bootstrap&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla_ES_modules-F7DF1E?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs&logoColor=white)
![PHP](https://img.shields.io/badge/PHP_8-PDO-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-MariaDB-4479A1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/license-All_Rights_Reserved-red)

### 🎮 [العب دلوقتي أونلاين: cicurel1927.gamer.gd](https://cicurel1927.gamer.gd)

<img src="docs/screenshots/01-intro.jpg" alt="ليلة الجريمة: الانترو السينمائي" width="85%">

</div>

---

## 🎬 Trailer

<div align="center">

[![شاهد التريلر](docs/trailer/trailer-thumbnail.jpg)](docs/trailer/Cicurel-1927-Trailer.mp4)

**▶ دوس على الصورة عشان تشوف التريلر (دقيقة و13 ثانية)**

</div>

---

## 📜 The Story — القصة

القضية **حقيقية**: مقتل سولومون شيكوريل في 4 مارس 1927 في فيلته بالجيزة.
اتقبض على أربعة: الشوفير السابق **خريستو**، و**موراماركو**، و**جاكويل**، و**يوسف بشارة**.
بسبب «الامتيازات الأجنبية» المحاكمة اتقسمت، وواحد بس اتعدم. والتاريخ عمره ما أثبت مين اللي مسك السكينة.

اللعبة بتحطك جوه الملف: الأحداث الأساسية من مصادر تاريخية (موجودة في صفحة `case-file.html`)، والحوار والمشاهد إبداع للعبة.

## 🎮 How to Play — اللعبة ماشية إزاي

| المرحلة | إنت بتعمل إيه |
|---|---|
| **1. الانترو** | مشهد سينمائي بالليل جوه الفيلا: ليلة الجريمة. |
| **2. الفيلا (الصبح)** | بتمشي بنفسك (First-person)، تفحص الأدلة بـ `E`، وتكلم الشهود وش لوش. 6 أدلة لازم تلمها. |
| **3. قسم الجيزة** | الشاويش حسنين بيجيبلك المتهمين واحد واحد. كل واحد بيقول روايته، وإنت تقرر: **«خدوه على الحجز»** بالدليل اللي يكدّبه، أو **«سيبوه يمشي»**. |
| **4. الاتهام** | مين اللي مسك السكينة؟ اختيارك بيغيّر النهاية... بس الملف عمره ما اتقفل بجد. |

- ⏱️ **التايمر:** 15 دقيقة قبل ما الحكمدار يقفل القضية، وكل غلطة بتخصم 30 ثانية.
- 📈 **شريط الأدلة** + **السكور** + **رتبة المحقق** في الآخر، والنتيجة بتتحفظ في MySQL.
- 📓 **نوتة المحقق:** الأدلة، أقوال المتهمين، والتناقضات اللي في الملف.
- 📱 بتشتغل على **اللابتوب والموبايل** (جويستك على الشاشة).

## 🖼️ Screenshots

| | |
|---|---|
| ![شاهدة في الفيلا](docs/screenshots/02-villa-witness.jpg) | ![الجرامافون في الصالة](docs/screenshots/03-gramophone.jpg) |
| **الفيلا:** كلام وش لوش مع الشهود | **الصالة:** الجرامافون |
| ![فحص دليل](docs/screenshots/04-clue.jpg) | ![قسم الجيزة](docs/screenshots/05-station.jpg) |
| **فحص الأدلة** وملاحظة المحقق | **قسم الجيزة:** الشاويش حسنين |
| ![القرار](docs/screenshots/06-verdict.jpg) | ![نوتة المحقق](docs/screenshots/07-notebook.jpg) |
| **القرار:** حجز ولا يمشي؟ | **نوتة المحقق** |
| ![النهاية](docs/screenshots/08-ending.jpg) | ![لوحة الأدمن](docs/screenshots/09-admin.png) |
| **النهاية المفتوحة** | **لوحة الأدمن (CRUD)** |

## 🛠️ Tech Stack

| الطبقة | المستخدم | ليه |
|---|---|---|
| **HTML** | Semantic HTML5, ARIA | 3 شاشات (البداية، اللعب، النهاية) + Modals |
| **CSS** | Bootstrap 5 (RTL) + Tailwind CSS (prefix `tw:`) + CSS Layers | Bootstrap للـ progress bar والـ modals والأزرار، وTailwind لشكل ملف القضية |
| **JavaScript** | Vanilla JS, ES Modules, `fetch` + `async/await`, Web Audio | منطق اللعبة كله من غير frameworks |
| **3D** | Three.js (glTF + meshopt) | الفيلا والقسم والشخصيات |
| **Backend** | PHP 8 + PDO (prepared statements) + Sessions | API بترجع JSON، والتصحيح والسكور على السيرفر |
| **Database** | MySQL / MariaDB | الأدلة، روايات المتهمين، التناقضات، الرتب، النتايج، الأدمن |
| **Voices** | Google Gemini TTS (أصوات مصرية `ar-EG`) | 43 جملة متسجلة |

```
index.html -> js/main.js -> js/api.js -> api/*.php -> includes/connect.php -> MySQL
                         -> js/game/engine.js (Three.js world)
                         -> js/dialogue.js + js/story.js + js/audio.js
admin/*.php  -> CRUD on questions + player results
```

شرح كل ملف بالتفصيل: [`docs/FILES-EXPLAINED.md`](docs/FILES-EXPLAINED.md)

## 🔒 Security

- Prepared statements في كل استعلام (مفيش SQL injection).
- `htmlspecialchars` على كل output في PHP، و`textContent` في JavaScript (مفيش XSS).
- الإجابات الصح مش بتتبعت للمتصفح أصلًا؛ التصحيح والسكور على السيرفر بس.
- الأدمن: `password_hash` / `password_verify`، `session_regenerate_id`، و CSRF token في كل فورم.

## 🚀 Run Locally — التشغيل

### الطريقة 1: XAMPP (الأسهل)
1. انسخ الفولدر لـ:
   ```
   C:\xampp\htdocs\cicurel-game
   ```
2. شغّل **Apache** و **MySQL** من XAMPP.
3. من phpMyAdmin اعمل Import بالترتيب:
   ```
   database/schema.sql
   database/seed.sql
   ```
4. لو باسورد MySQL مش فاضي، أو البورت مش `3306`، عدّلهم في:
   ```
   includes/config.php
   ```
5. افتح:
   ```
   http://localhost/cicurel-game/
   http://localhost/cicurel-game/admin/
   ```

### الطريقة 2: `start.bat` (ضغطة واحدة)
بيشغل MariaDB محمولة + سيرفر محلي ويعمل Import للداتابيز لوحده. محتاج:
```
PHP 8 (أو XAMPP)
Node.js (اختياري)
MariaDB zip مفكوك في: server\mariadb\
```
وبعدين دبل كليك على `start.bat` واللعبة تفتح على:
```
http://localhost:8000/
```

### الطريقة 3: استضافة مجانية (InfinityFree)
1. اعمل حساب وموقع جديد، ومن صفحة MySQL Databases اعمل داتابيز.
2. اعمل ملف الداتابيز بباسورد أدمن جديد، وارفعه من phpMyAdmin (Import):
   ```
   php tools/build_hosting_sql.php "new-admin-password" > hosting.sql
   ```
3. ارفع ملفات اللعبة جوه `htdocs` (من غير `docs` و `src` و `tools`).
4. انسخ `includes/config.local.example.php` باسم `config.local.php` واكتب فيه بيانات الداتابيز اللي في لوحة الاستضافة.

### Admin
حساب الأدمن الافتراضي (غيّره بعد أول دخول):
```
admin / cicurel1927
```

## 👥 Team

| الاسم | |
|---|---|
| **عمر أحمد** | Omar Ahmed |
| **محمد تامر** | Mohamed Tamer |
| **علي أحمد** | Ali Ahmed |
| **أحمد علي** | Ahmed Ali |

**CET214 — Web Programming** · Elsewedy University of Technology · Fall 2026 · Project 3 "Mystery Case Quiz"

## 📚 Sources & Credits

- **المصادر التاريخية:** كاملة في صفحة «ملف القضية الحقيقي» [`case-file.html`](case-file.html) (Samir Raafat / egy.com، الأهرام، أبحاث أكاديمية).
- **Libraries:** Bootstrap (MIT)، Three.js (MIT)، Tailwind CSS (MIT).
- **Fonts:** Amiri و Aref Ruqaa (SIL OFL).
- **3D Models:** Quaternius «Ultimate Modular Men/Women» (CC0)، Lantern — Microsoft (CC0)، Damask Chair — Wayfair (CC-BY 4.0) من glTF Sample Assets.
- **Music:** «أهو ده اللي صار» — ألحان سيد درويش (1919)، لمشروع جامعي فقط وكل الحقوق لأصحابها.
- **Voices:** Google Gemini TTS.

> ⚠️ اللعبة مستوحاة من قضية حقيقية. الحوار والمشاهد خيال للعبة، والنهاية «من وحي خيال المؤلف». مفيش أي اتهام لشخص حقيقي بإنه هو اللي طعن.

## ⚖️ License

**© 2026 — All Rights Reserved.** ممنوع نسخ أو استخدام أو نشر أي جزء من الكود أو القصة أو الأصوات من غير إذن مكتوب من الفريق. التفاصيل في [`LICENSE`](LICENSE).

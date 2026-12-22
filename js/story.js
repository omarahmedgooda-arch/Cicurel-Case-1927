// story.js - the fixed words of the story: the intro, Kaissi Pasha, the two witnesses
// in the villa, and the dramatic moments.
// The clues and the interrogation (each suspect's claim, the right clue, his reply) live in
// MySQL, so they can be edited from the admin panel.
//
// A line = { who: 'kaissi', text: '...', voice: 'kaissi_01' }  (voice = audio file id, optional)
// Who is who: the names are in dialogue.js (PEOPLE).

// Short, clear intro. Voiced lines have a "voice" id (files in assets/audio/voices).
export const INTRO = [
    { title: 'الجيزة - مارس ١٩٢٧' },
    { who: 'narrator', voice: 'intro_01', text: 'سولومون شيكوريل... صاحب أكبر محلات في مصر. راجل غني، وكل الناس عارفاه.' },
    { who: 'narrator', voice: 'intro_02', text: 'كان مستني خزنة جديدة توصل فيلته في الجيزة الصبح... بس في ناس ماكانتش ناوية تستنى الصبح.' },
    { title: 'فيلا شارع الرماحة - الساعة ١ بعد نص الليل' },
    { who: 'whisper', voice: 'intro_03', text: 'Quick... the drawer! (بسرعة... الدرج!)' },
    { title: 'الفجر' },
    { who: 'caller', voice: 'intro_04', text: 'كمال أفندي! الخواجة شيكوريل اتقتل في فيلته... والقيسي باشا مستنيك هناك حالًا!' },
];

// The briefing: Kaissi Pasha meets the player at the villa gate. Short, all voiced.
export const BRIEFING = [
    { who: 'kaissi', voice: 'kaissi_01', text: 'صباح الخير يا كمال أفندي. الخواجة شيكوريل اتقتل في أوضة نومه، ومجوهراته اتسرقت.' },
    { who: 'kaissi', voice: 'kaissi_02', text: 'قدامك لحد المغرب. لو مالقيناش حاجة، الحكمدار هيقفل الملف ويقول حرامية وهربوا.' },
    { who: 'kaissi', voice: 'kaissi_10', text: 'محدش كسر باب ولا شباك، يعني حد من جوه ساعدهم. قبضنا على تلاتة وخدناهم القسم. لِم الأدلة الأول، عشان تعرف مين فيهم بيكدب.' },
];

// The detective asks first (an open question, worded differently for each person),
// then the witness answers with ONE line and the clue goes in the notebook.
// (key = the clue code in MySQL = the person's id)
export const DETECTIVE_ASKS = {
    elvire:  { who: 'detective', voice: 'det_ask_elvire', text: 'معلش يا هانم، أنا عارف إنك تعبانة... شُفتي أو سمعتي حاجة الليلة دي؟' },
    doorman: { who: 'detective', voice: 'det_ask_doorman', text: 'إنت يا عم حمادة قاعد على الباب طول الليل... عدّى عليك حاجة غريبة؟' },
    officer: { who: 'detective', voice: 'det_ask_officer', text: 'إنت أول واحد وصل الأوضة يا عسكري... لاحظت حاجة؟' },
};

export const WITNESS_LINES = {
    elvire:  { who: 'elvire', voice: 'elvire_02', text: 'حطوا على وشي منديل فيه بنج يا مسيو. قبل ما أغيب، سمعتهم بيتكلموا إنجليزي مكسّر... وطلياني.' },
    doorman: { who: 'doorman', voice: 'doorman_01', text: 'أيوه يا بيه... أوتومبيل الكونتيسة، اللي خريستو الشوفير القديم بيسوقه، كان واقف على الناصية بعد نص الليل.' },
};

// What the detective notices about objects that are not clues (inspect only).
// Voice file = obs_<id>.mp3 (the clue objects use obs_<clue code>.mp3 for their MySQL observation).
export const OBSERVATIONS = {
    tracks:     'آثار عجل عربية كبيرة على التراب. مش حنطور.',
    window:     'الشباك مقفول من جوه. يعني محدش كسر حاجة عشان يدخل.',
    invoice:    'فاتورة خزنة جديدة كانت هتتركب الصبح. يعني الحرامية كانوا عارفين إن دي آخر ليلة.',
};

// The police officer guarding the bedroom: he salutes, answers, then leaves the villa
export const OFFICER_LINE = { who: 'officer', voice: 'officer_01', text: 'تمام يا أفندم! محدش لمس حاجة في الأوضة، كله زي ما لقيناه. عن إذن سعادتك.' };

// The detective's own remark when he switches the gramophone off (task 1)
export const GRAMOPHONE_OFF = { voice: 'obs_gramophone', text: 'سكت الجرامافون. كده أحسن، عشان أعرف أفكر.' };

// The interrogation room
// The sergeant salutes first: he works for the detective, he does not give him orders
export const STATION_INTRO = { who: 'sergeant', voice: 'sergeant_01', text: 'تمام يا أفندم! القيسي باشا بعتني تحت أمر سعادتك. هجيبلك المتهمين واحد ورا التاني... واللي تشك فيه، أرميهولك في الحجز يا باشا.' };

// The sergeant says who each suspect is, before he talks (so the player knows why he is here)
export const SUSPECT_INTROS = {
    moramarco: { who: 'sergeant', voice: 'sergeant_02', text: 'ده موراماركو، الشوفير الجديد بتاع الخواجة. أوضته في جنب الفيلا، ليها باب لوحدها من الجنينة.' },
    christo:   { who: 'sergeant', voice: 'sergeant_03', text: 'ده خريستو، الشوفير القديم. الخواجة رفده من كام شهر، وبقى شوفير عند الكونتيسة.' },
    bishara:   { who: 'sergeant', voice: 'sergeant_04', text: 'ده يوسف بشارة، تاجر دهب، وقريب لموراماركو. زمان اشترى منه حاجات مسروقة. يا ترى كان معاهم الليلة دي؟' },
    jacoel:    { who: 'sergeant', voice: 'sergeant_05', text: 'وده داريو جاكويل. لسه جايبينه حالًا، بعد ما موراماركو قال اسمه.' },
};

// After the right move: the sergeant reads the police record: why he goes to the cell (or home)
export const JAIL_REASONS = {
    moramarco: { who: 'record', voice: 'record_moramarco', text: 'موراماركو للحجز: قال إنه كان نايم، والكشاف والقناع كانوا تحت سريره.' },
    christo:   { who: 'record', voice: 'record_christo', text: 'خريستو للحجز: قال إنه ماهوّبش ناحية الفيلا، وعم حمادة البواب شاف عربية الكونتيسة اللي بيسوقها على الناصية.' },
    jacoel:    { who: 'record', voice: 'record_jacoel', text: 'جاكويل للحجز: قال إنه مايعرفهمش، وموراماركو اعترف إنه كان معاهم.' },
    bishara:   { who: 'record', voice: 'record_bishara', text: 'بشارة روّح: كلامه صادق، ومفيش أي دليل إنه كان في الفيلا الليلة دي.' },
};

// A wrong move: the sergeant corrects the player (and the server takes 30 seconds)
export const WRONG_CLUE = { voice: 'sergeant_wrong_clue', text: 'الشاويش: الدليل ده مالوش علاقة بكلامه يا أفندي. (-30 ثانية)' };
export const WRONG_BELIEF = { voice: 'sergeant_wrong_belief', text: 'الشاويش: لامؤاخذة يا أفندم... ده شكله بيكدب. الأدلة اللي معاك بتقول غير كده. (-30 ثانية)' };

// After the last suspect, before the accusation
export const BEFORE_ACCUSE = { who: 'sergeant', voice: 'sergeant_06', text: 'خلصنا يا أفندم. بس الحكمدار عايز اسم واحد: مين فيهم اللي مسك السكينة؟' };

// A contradiction (disputed fact) appears in the notebook after some clues / suspects
// contradiction id (MySQL) => { clue: code } or { question: id }
export const CONTRADICTION_AFTER = {
    1: { question: 2 },      // number of stab wounds (after Moramarco confesses)
    2: { clue: 'bottle' },   // ether or chloroform
    3: { question: 4 },      // who was the brain of the plan
    4: { clue: 'drawer' },   // value of the jewels
};

export const TIME_UP = {
    title: 'الوقت خلص',
    voice: 'kaissi_11',
    text: 'المغرب أدّن، والحكمدار عايز اسم دلوقتي: مين اللي مسك السكينة؟',
};

// The first line of the final scene, depending on who the player accused
export const ACCUSATION_LINES = {
    jacoel:    { voice: 'accuse_jacoel', text: 'إنت اتهمت جاكويل، والمحكمة المصرية حكمت عليه بالإعدام.' },
    moramarco: { voice: 'accuse_moramarco', text: 'إنت اتهمت موراماركو. بس هو إيطالي، فاتحاكم في إيطاليا.' },
    christo:   { voice: 'accuse_christo', text: 'إنت اتهمت خريستو. بس هو يوناني، فاتحاكم في محكمة يونانية في إسكندرية.' },
    dagaro:    { voice: 'accuse_dagaro', text: 'إنت اتهمت داجارو. بس هو إيطالي، فاتحاكم في إيطاليا، ودوره في الملف صغير.' },
};

// The last voiced line of the game (final scene)
export const FINAL_LINE = { who: 'detective', voice: 'final_02', text: 'الأربعة قالوا «أنا ماطعنتش»... ولو اللي طعن لسه عايش؟' };

/* =====================================================================
   제록이의 마음쉼터 — 다국어(i18n) 기반 (KO / EN 시범 운영)
   ---------------------------------------------------------------------
   · 한국어(ko)가 기본이고, 영어(en)는 시범 전환입니다.
   · 중국어·일본어·베트남어·러시아어를 추가할 때는 아래 DICT 에
     "zh": { ... } 처럼 언어 묶음만 하나 더 넣고 SUPPORTED 에 코드를
     추가하면 됩니다. 화면 쪽 코드는 t("key") 로만 읽습니다.
   · 위기개입 번호(109 · 1577-0199 · 119 · 112)와 마들랜 안내는
     언어와 상관없이 js/copy.js 의 CONTACTS 하나만 씁니다. 여기서는
     버튼에 보이는 이름만 번역하고, 번호·주소는 절대 여기서 바꾸지 않습니다.
   · 고른 언어는 이 기기에만 저장됩니다(jeroki-lang). 서버로 보내지 않습니다.
   ===================================================================== */
(function () {
    "use strict";

    var STORAGE_KEY = "jeroki-lang";
    var SUPPORTED = ["ko", "en"];
    var DEFAULT_LANG = "ko";
    var _lang = DEFAULT_LANG;
    var _listeners = [];
    var _origTitle = "";

    // ---- 번역 사전 ----------------------------------------------------
    // 한국어 문구는 HTML/앱 코드에 원래 있던 문장을 그대로 씁니다(기본값).
    // 여기에는 한국어가 아닌 언어의 문장만 둡니다. 한국어로 되돌릴 때는
    // 각 요소에 처음 있던 원문(아래 apply 참고)을 되돌려 놓습니다.
    var DICT = {
        en: {
            "brand.univ": "Jeju National University",
            "brand.app": "Jerok's Mind Shelter",
            "splash.hint": "Tap to start",
            "lang.group": "Language",

            "tab.home": "Home",
            "tab.game": "Chick",
            "tab.island": "Island",
            "tab.chat": "Jerok",
            "tab.records": "Records",

            "signal.red": "🔴 I'm in danger right now",
            "signal.orange": "🟠 A little hard",
            "signal.green": "🟢 I'm okay right now",

            "crisis.title": "🔴 If you're having dangerous thoughts right now",
            "crisis.desc": "Don't carry this alone. Pause that thought for a moment, and reach out right now.",
            "crisis.nomonitor": "⚠️ This app does not notify your school or counselors. No one will contact anyone for you, so please reach out <b>yourself</b> right now.",
            "crisis.tip": "💨 Right now, take one slow, deep breath. You are not alone.",
            "crisis.cta": "🐣 Not right now — go see the chick",

            "contact.center": "Student Counseling Center",
            "contact.109": "109 Suicide Prevention Hotline",
            "contact.109sms": "109 Text Counseling (Madlan)",
            "contact.madlan-kakao": "Madlan KakaoTalk Counseling",
            "contact.madlan-app": "Madlan app download & guide",
            "contact.1577": "1577-0199 Mental Health Crisis Line",
            "contact.119": "119 Emergency",
            "contact.112": "112 Police",
            "contact.hours.24": "24 hours",

            "mood.intro.title": "Shall we set today's island weather together?",
            "mood.intro.body": "The sky over Jerok Island follows your heart.<br>Just three quick questions, and we'll open the island with today's weather.",
            "mood.intro.ok": "Sure",
            "mood.intro.skip": "Just look around",

            "mood.questions": [
                { q: "How have you been sleeping lately?",
                  sub: "Think about the past 2 weeks",
                  a: [["🌙", "Sleeping well", "I fall asleep soon after lying down", 0],
                      ["😶", "Tossing and turning", "It takes a while to fall asleep", 1],
                      ["🌑", "Hardly sleeping", "The nights feel long", 2]] },
                { q: "How has your mood been?",
                  sub: "Not good or bad — just your usual lately",
                  a: [["🙂", "Okay", "I've had things to smile about", 0],
                      ["😐", "Feeling low", "Nothing feels interesting", 1],
                      ["😔", "Having a hard time", "I feel blue often", 2]] },
                { q: "Does getting through the day feel heavy?",
                  sub: "How is it to get things done?",
                  a: [["👍", "Manageable", "It goes along okay", 0],
                      ["😮‍💨", "Sometimes overwhelming", "Some days pile up", 1],
                      ["🫠", "Overwhelming most days", "I feel like I'm just holding on", 2]] }
            ],

            "mood.weather.clear": "Sunny",
            "mood.weather.hot": "Cloudy",
            "mood.weather.rain": "Rainy",
            "mood.weather.line": "Today's island weather",

            "mood.result.red.title": "You must be very worn out",
            "mood.result.red.desc": "If you've been holding on this much, it's too much to carry alone.<br>I'll put up places you can reach right now.",
            "mood.result.orange.title": "It seems like a hard time",
            "mood.result.orange.desc": "It's okay to go slowly.<br>Take it easy with the chick today.",
            "mood.result.green.title": "You seem okay today",
            "mood.result.green.desc": "Days that pass like this are precious too.<br>Have fun on the island.",

            "mood.result.helpBtn": "Show me where to get help",
            "mood.result.chickNow": "I'd rather see the chick now",
            "mood.result.meetChick": "🐣 Meet the chick",
            "mood.result.home": "Look around on Home",
            "mood.result.note": "This is not a test. You can change it anytime from the traffic light on Home.",
            "mood.back": "← Previous question",
            "mood.skip": "Skip",

            "mood.care.green": {
                title: "You can try this today",
                todo: ["Listen to one favorite song", "Take a short walk in the fresh air", "Think of one thing you were grateful for today"],
                help: "If your mind feels heavy at any time, you can reach out below."
            },
            "mood.care.orange": {
                title: "What you can do now",
                todo: ["Breathe in for 4 seconds, hold 4, breathe out for 4 — a few times", "Drink a glass of water and rest a moment", "Send a short hello to someone you trust"],
                help: "If it feels like too much to carry alone, talking with someone helps. If calling feels hard, text or KakaoTalk works too."
            },
            "mood.care.red": {
                title: "What you can do right now",
                todo: ["Take slow breaths where you are", "Move away from anything that could be dangerous", "Stay near someone close or contact them"],
                help: "Right now, don't carry this alone — reach out right below. This app will not notify anyone for you."
            },

            "onboarding.prev": "Back",
            "onboarding.next": "Next",
            "onboarding.ok": "Got it",
            "onboarding.does": "✅ What it does",
            "onboarding.doesNot": "🚫 What it doesn't do",
            "onboarding.intro": [
                { title: "Jerok's Mind Shelter is",
                  lines: [
                      "An app for Jeju National University students to check in on their mind lightly each day and connect to help when needed.",
                      "A place to rest while raising a chick and tending Jerok Island."
                  ] },
                { title: "What it does · What it doesn't do",
                  does: [
                      "Helps you check your mind briefly today and shows guidance that fits",
                      "Connects you to places where you can get help, all in one place",
                      "Lets you open up and look at your feelings with Jerok"
                  ],
                  doesNot: [
                      "It is not a counselor. It does not replace professional counseling, diagnosis, or treatment",
                      "School staff or counselors are not watching in real time. Even if you write \"help me\", it is not sent anywhere, and no one will contact anyone for you",
                      "If you express crisis, it shows a guide card, but it is not a clinical assessment",
                      "It does not ask for your name, student ID, or contact info. No records remain with the institution or server, and you can delete everything saved on this phone anytime from the Records tab"
                  ] },
                { title: "Operation · Contact",
                  lines: [
                      "Operated by the Jeju National University Student Welfare Division.",
                      "If you need help, please reach out directly below."
                  ],
                  showContacts: true }
            ],

            "island.loading": "Loading Jerok Island…",
            "island.loadingSub": "Just a moment",
            "chat.status": "● Listening",
            "chat.placeholder": "Write down how you feel right now"
        }
    };

    function readSaved() {
        try {
            var v = localStorage.getItem(STORAGE_KEY);
            if (v && SUPPORTED.indexOf(v) >= 0) return v;
        } catch (e) {}
        return DEFAULT_LANG;
    }

    function save(lang) {
        try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    }

    function normalize(lang) {
        var code = String(lang || "").toLowerCase().split("-")[0];
        return SUPPORTED.indexOf(code) >= 0 ? code : DEFAULT_LANG;
    }

    // 문장 하나를 가져옵니다. 없으면 fallback → 한국어 원문 순서로 돌려줍니다.
    function t(key, fallback) {
        var table = DICT[_lang];
        if (table && Object.prototype.hasOwnProperty.call(table, key)) return table[key];
        if (fallback !== undefined) return fallback;
        return key;
    }

    function has(key) {
        var table = DICT[_lang];
        return !!(table && Object.prototype.hasOwnProperty.call(table, key));
    }

    // ---- DOM 에 반영 ---------------------------------------------------
    // data-i18n="key"           → textContent
    // data-i18n-html="key"      → innerHTML (사전에서 만든 안전한 문장만)
    // data-i18n-placeholder     → placeholder
    // data-i18n-aria            → aria-label
    // 한국어로 돌아갈 때를 위해 요소가 처음 품고 있던 원문을 기억해 둡니다.
    function apply(root) {
        var scope = root || document;
        if (!scope || !scope.querySelectorAll) return;
        scope.querySelectorAll("[data-i18n]").forEach(function (el) {
            var key = el.getAttribute("data-i18n");
            if (typeof el._i18nKoText !== "string") el._i18nKoText = el.textContent;
            var val = (_lang !== DEFAULT_LANG && has(key)) ? t(key) : null;
            el.textContent = (val !== null && val !== undefined) ? String(val) : el._i18nKoText;
        });
        scope.querySelectorAll("[data-i18n-html]").forEach(function (el) {
            var key = el.getAttribute("data-i18n-html");
            if (typeof el._i18nKoHtml !== "string") el._i18nKoHtml = el.innerHTML;
            var val = (_lang !== DEFAULT_LANG && has(key)) ? t(key) : null;
            el.innerHTML = (val !== null && val !== undefined) ? String(val) : el._i18nKoHtml;
        });
        scope.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
            var key = el.getAttribute("data-i18n-placeholder");
            if (typeof el._i18nKoPlaceholder !== "string") el._i18nKoPlaceholder = el.getAttribute("placeholder") || "";
            var val = (_lang !== DEFAULT_LANG && has(key)) ? t(key) : null;
            el.setAttribute("placeholder", (val !== null && val !== undefined) ? String(val) : el._i18nKoPlaceholder);
        });
        scope.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
            var key = el.getAttribute("data-i18n-aria");
            if (typeof el._i18nKoAria !== "string") el._i18nKoAria = el.getAttribute("aria-label") || "";
            var val = (_lang !== DEFAULT_LANG && has(key)) ? t(key) : null;
            el.setAttribute("aria-label", (val !== null && val !== undefined) ? String(val) : el._i18nKoAria);
        });
        if (scope === document || scope === document.documentElement) {
            document.documentElement.setAttribute("lang", _lang);
            if (_origTitle) {
                document.title = (_lang === "en") ? "Jerok's Mind Shelter | Jeju National University" : _origTitle;
            }
        }
    }

    function paintSwitches() {
        document.querySelectorAll("#lang-switch button[data-lang]").forEach(function (b) {
            var on = b.getAttribute("data-lang") === _lang;
            b.setAttribute("aria-pressed", on ? "true" : "false");
            b.classList.toggle("on", on);
        });
    }

    function notify() {
        paintSwitches();
        _listeners.forEach(function (fn) { try { fn(_lang); } catch (e) {} });
        try { document.dispatchEvent(new CustomEvent("jerok:langchange", { detail: { lang: _lang } })); } catch (e) {}
    }

    function setLang(lang) {
        var next = normalize(lang);
        if (next === _lang) { apply(document); paintSwitches(); return _lang; }
        _lang = next;
        save(_lang);
        apply(document);
        notify();
        return _lang;
    }

    function toggle() { return setLang(_lang === "ko" ? "en" : "ko"); }

    function onChange(fn) { if (typeof fn === "function") _listeners.push(fn); }

    function bindSwitches() {
        document.querySelectorAll("#lang-switch button[data-lang]").forEach(function (b) {
            if (b._i18nBound) return;
            b._i18nBound = true;
            b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
        });
        paintSwitches();
    }

    // ---- 시작 ------------------------------------------------------------
    _origTitle = document.title;
    _lang = readSaved();

    function boot() {
        bindSwitches();
        apply(document);
        if (_lang !== DEFAULT_LANG) notify();
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();

    window.JerokI18n = {
        SUPPORTED: SUPPORTED.slice(),
        lang: function () { return _lang; },
        setLang: setLang,
        toggle: toggle,
        t: t,
        has: has,
        apply: apply,
        onChange: onChange,
        normalize: normalize
    };
})();

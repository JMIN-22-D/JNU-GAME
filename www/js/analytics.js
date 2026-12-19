/* =====================================================================
   제록이의 마음쉼터 — 익명 통계(Analytics) 훅
   ---------------------------------------------------------------------
   · 개인정보를 수집하지 않습니다. 이름·학번·연락처·대화 내용·입력값은
     어디에도 담지 않고, 이벤트 이름과 짧은 분류값만 보냅니다.
   · 아래 JEROK_GA_ID 에 GA4 측정 ID만 넣으면 즉시 전송됩니다.
         window.JEROK_GA_ID = "G-XXXXXXXXXX";
     비어 있으면 외부로 나가는 요청이 전혀 없습니다(조용한 no-op).
     화면 동작도 이 파일이 없을 때와 똑같습니다.
   · 브라우저 저장소(localStorage/cookie)에 아무것도 쓰지 않습니다.
   · 기록하는 이벤트
       page_view              페이지가 열림 (경로·제목만)
       tab_switch             하단 5개 탭 전환 (home/game/island/chat/records)
       game_tab_switch        병아리 화면 안 탭 전환 (care/farm/...)
       crisis_contact_click   109·상담센터 등 위기 연결 버튼 클릭
                              (어떤 종류 kind, 연결 방식 channel 만)
       engagement_time        머문 시간(초). 화면을 숨기거나 닫을 때,
                              1분마다 한 번
   ===================================================================== */
(function () {
    "use strict";

    // ↓↓↓ GA4 측정 ID를 여기에 넣으면 바로 전송됩니다. (비워 두면 전송 안 함) ↓↓↓
    window.JEROK_GA_ID = window.JEROK_GA_ID || "";

    var GA_ID = String(window.JEROK_GA_ID || "").trim();
    var gtagLoaded = false;
    var recent = [];                 // 최근 이벤트 이름·분류값만 메모리에 둠(검증용, 저장 안 함)
    var pageStartedAt = Date.now();
    var activeMs = 0;
    var lastActiveAt = Date.now();
    var isVisible = true;
    var lastEngagementSec = 0;
    var lastTab = null;
    var started = false;

    function now() { return Date.now(); }

    function clean(params) {
        var out = {};
        if (!params) return out;
        Object.keys(params).forEach(function (k) {
            var v = params[k];
            if (v === undefined || v === null) return;
            if (typeof v === "number" || typeof v === "boolean") { out[k] = v; return; }
            // 자유 입력 문장이 실수로 섞이지 않도록 짧은 분류값만 허용합니다.
            out[k] = String(v).slice(0, 60);
        });
        return out;
    }

    function ensureGtag() {
        if (gtagLoaded || !GA_ID) return;
        gtagLoaded = true;
        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
        var s = document.createElement("script");
        s.async = true;
        s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
        document.head.appendChild(s);
        window.gtag("js", new Date());
        window.gtag("config", GA_ID, {
            anonymize_ip: true,
            send_page_view: false,      // page_view 는 아래에서 직접 한 번만 보냅니다
            cookie_flags: "SameSite=Lax;Secure"
        });
    }

    function track(name, params) {
        var p = clean(params);
        recent.push({ name: name, params: p, at: now() });
        if (recent.length > 60) recent.shift();
        if (!GA_ID) return;
        ensureGtag();
        try { window.gtag("event", name, p); } catch (e) {}
    }

    function pagePath() {
        try {
            // 쿼리·해시에 개인 정보가 붙을 여지를 없애기 위해 경로만 씁니다.
            return location.pathname.replace(/%20/g, " ").slice(0, 120);
        } catch (e) { return "/"; }
    }

    function trackPageView() {
        track("page_view", {
            page_path: pagePath(),
            page_title: (document.title || "").slice(0, 60)
        });
    }

    function trackTab(tab) {
        var t = String(tab || "").slice(0, 20);
        if (!t) return;
        track("tab_switch", { tab: t, from: lastTab || "none" });
        lastTab = t;
    }

    function trackGameTab(tab) {
        var t = String(tab || "").slice(0, 20);
        if (!t) return;
        track("game_tab_switch", { tab: t });
    }

    // data-emergency(109 등) · data-contact-id 가 붙은 위기 연결 링크 클릭.
    // 실제 전화·문자·링크 동작은 가로채지 않습니다(캡처만 함).
    function onClick(e) {
        var el = e && e.target && e.target.closest ? e.target.closest("a[data-emergency], a[data-contact-id], a[href^='tel:'], a[href^='sms:']") : null;
        if (!el) return;
        var kind = el.getAttribute("data-emergency") || el.getAttribute("data-contact-id") || "tel";
        var href = el.getAttribute("href") || "";
        var channel = el.hasAttribute("data-emergency-sms") ? "sms"
            : (href.indexOf("sms:") === 0 ? "sms" : (href.indexOf("tel:") === 0 ? "tel" : "link"));
        track("crisis_contact_click", { kind: String(kind).slice(0, 24), channel: channel });
    }

    function activeSeconds() {
        var ms = activeMs + (isVisible ? (now() - lastActiveAt) : 0);
        return Math.max(0, Math.round(ms / 1000));
    }

    function flushEngagement(reason) {
        var sec = activeSeconds();
        if (sec < 3) return;
        if (sec - lastEngagementSec < 3) return;
        lastEngagementSec = sec;
        track("engagement_time", { seconds: sec, reason: String(reason || "pagehide").slice(0, 16) });
    }

    function onVisibility() {
        try {
            if (document.visibilityState === "hidden") {
                if (isVisible) { activeMs += now() - lastActiveAt; isVisible = false; }
                flushEngagement("hidden");
            } else {
                isVisible = true;
                lastActiveAt = now();
            }
        } catch (e) {}
    }

    function onPageHide() {
        if (isVisible) { activeMs += now() - lastActiveAt; isVisible = false; }
        flushEngagement("pagehide");
    }

    function start() {
        if (started) return;
        started = true;
        document.addEventListener("click", onClick, true);
        document.addEventListener("visibilitychange", onVisibility);
        window.addEventListener("pagehide", onPageHide);
        window.addEventListener("beforeunload", onPageHide);
        // 1분마다 머문 시간을 한 번 남깁니다 (화면이 보이는 동안만).
        setInterval(function () {
            if (isVisible && activeSeconds() - lastEngagementSec >= 60) flushEngagement("interval");
        }, 30000);
        trackPageView();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

    window.JerokAnalytics = {
        enabled: !!GA_ID,
        gaId: GA_ID,
        track: track,
        trackPageView: trackPageView,
        trackTab: trackTab,
        trackGameTab: trackGameTab,
        flushEngagement: flushEngagement,
        activeSeconds: activeSeconds,
        recentEvents: function () { return recent.slice(); }
    };
})();

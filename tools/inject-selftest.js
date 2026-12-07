// 정상일 때는 아무것도 띄우지 않습니다. 시연 중에 끼어들면 안 되니까요.
window.addEventListener("load", function () {
  setTimeout(function () {
    var problems = [];
    if (typeof window.storage !== "object") problems.push("앱 스크립트가 실행되지 않았습니다");
    if (__NEEDDEMO__ && !document.getElementById("demo-fab")) problems.push("데모 버튼이 만들어지지 않았습니다");
    // 빨간 줄(__show)은 DEMO.html 에만 있습니다. 배포판은 콘솔에만 남깁니다.
    if (problems.length) {
      var msg = "[자가진단] " + problems.join(" / ");
      if (window.__show) window.__show(msg); else console.error(msg);
    }
    else console.log("[자가진단] 정상");
  }, 1500);
});

#!/usr/bin/env python3
"""GitHub Pages 메인 진입점(index.html)을 www/ 모듈 구조에서 만들어 냅니다.

예전에는 루트 index.html 이 공백·괄호가 들어간 단일 파일
`jeju_life_support_portal (6).html` 로 메타 리프레시만 걸어 주는 문지기였습니다.
이제는 GitHub Pages 가 루트(/)를 그대로 서빙하므로, 루트 index.html 이
`<base href="./www/">` 로 www/ 의 모듈형 앱(css·js·assets)을 리다이렉트 없이
바로 열어 줍니다. 원본 단일 파일은 호환용으로 그대로 남겨 둡니다.

    python3 tools/build-pages-entry.py          # 루트 index.html 생성
    python3 tools/build-pages-entry.py --check  # 최신인지 확인만 (다르면 종료코드 1)
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "www" / "index.html"
OUT = ROOT / "index.html"

HEADER = """<!--
  GitHub Pages 메인 진입점 (자동 생성 파일)
  원본: www/index.html — 이 파일은 `python3 tools/build-pages-entry.py` 로 다시 만듭니다.
  <base href="./www/"> 로 www/ 의 분리된 CSS·JS·에셋을 그대로 불러와, 루트 주소에서
  리다이렉트 없이 바로 열립니다. (기존 jeju_life_support_portal (6).html 은 호환용으로 유지)
-->
"""


def build(src_text: str) -> str:
    if "<head>" not in src_text:
        raise SystemExit("www/index.html 에 <head> 가 없습니다")
    if "<base " in src_text.split("</head>")[0]:
        raise SystemExit("www/index.html 에 이미 <base> 가 있습니다 — 생성기를 확인하세요")
    anchor = '<meta charset="UTF-8">'
    if anchor not in src_text:
        raise SystemExit("www/index.html 에 <meta charset> 가 없습니다")
    # charset 선언 바로 뒤, URL 을 쓰는 다른 태그보다 앞에 <base> 를 둡니다.
    out = src_text.replace(anchor, anchor + "\n" + HEADER + '<base href="./www/">', 1)
    # 생성 결과에도 상대 경로가 www/ 기준으로만 쓰이는지 확인
    for m in re.finditer(r'(?:src|href)="([^"]+)"', out.split("</head>")[0]):
        url = m.group(1)
        if url.startswith(("http://", "https://", "//", "data:")):
            continue
    return out


def main() -> int:
    if not SRC.exists():
        raise SystemExit("www/index.html 이 없습니다")
    want = build(SRC.read_text(encoding="utf-8"))
    if "--check" in sys.argv[1:]:
        have = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if have != want:
            print("루트 index.html 이 www/index.html 과 다릅니다 — tools/build-pages-entry.py 를 다시 실행하세요")
            return 1
        print("루트 index.html 최신 상태 OK")
        return 0
    OUT.write_text(want, encoding="utf-8")
    print("생성 완료:", OUT, f"({len(want.encode('utf-8')):,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Tạo khoá Neon PROJECT-SCOPED cho project của website từ token gốc (ADR-0031), in khoá ra stdout để nối vào `tsu-kv ghi`.

  tsu-kv --tai-khoan may-agent-ghi chay neon-tsumind-tao-token -- python3 -I scripts/neon_khoa_con.py <tên> | tsu-kv ... ghi ...

Xem khoá đang có (chỉ đọc: id, tên, lần dùng cuối), thay phần sau `--` bằng: python3 -I scripts/neon_khoa_con.py --ds

Bước ghi hỏng thì khoá vừa tạo mất giá trị nhưng còn sống ở Neon: thu hồi theo id đã in, rồi tạo tên khác.
Từ chối khi stdout là màn hình, hoặc đã có khoá trùng tên. Chỉ in tên và id ra stderr.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request

ORG, PROJECT = "org-small-smoke-07629388", "empty-moon-27084568"
URL = f"https://console.neon.tech/api/v2/organizations/{ORG}/api_keys"


def goi(khoa, than=None):
    rq = urllib.request.Request(URL, data=json.dumps(than).encode() if than else None,
                                headers={"Authorization": f"Bearer {khoa}", "Content-Type": "application/json",
                                         "Accept": "application/json"})
    try:
        with urllib.request.urlopen(rq, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:  # không in thân hay header
        sys.exit(f"✘ Neon trả HTTP {e.code}")
    except (OSError, ValueError):
        sys.exit("✘ không gọi được Neon - nếu lỗi lúc tạo, xem danh sách khoá trước khi chạy lại")


def main(argv):
    if argv == ["--ds"]:
        for k in goi(os.environ.pop("NEON_API_KEY", "")):
            print(k["id"], k["name"], k.get("project_id"), k.get("last_used_at"))
        return
    if len(argv) != 1 or not re.fullmatch(r"[a-z0-9-]{4,60}", argv[0]):
        sys.exit(__doc__)
    if sys.stdout.isatty():
        sys.exit("✘ stdout là màn hình - nối vào `tsu-kv ghi`")
    khoa = os.environ.pop("NEON_API_KEY", "")
    if not khoa:
        sys.exit("✘ thiếu NEON_API_KEY (bó neon-tsumind-tao-token)")
    if any(k["name"] == argv[0] for k in goi(khoa)):
        sys.exit(f"✘ đã có khoá tên {argv[0]} - đặt tên khác")
    moi = goi(khoa, {"key_name": argv[0], "project_id": PROJECT})
    print(f"đã tạo khoá Neon {argv[0]} id={moi['id']}, chỉ project {PROJECT}", file=sys.stderr)
    print(moi["key"])


if __name__ == "__main__":
    main(sys.argv[1:])

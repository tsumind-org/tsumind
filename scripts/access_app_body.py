#!/usr/bin/env python3
"""Thân PUT/POST ứng dụng Cloudflare Access cho console - ĐỌC-SỬA-GHI (phiếu LO-0042, 15/12/2026).

`PUT /access/apps/<id>` của Cloudflare THAY toàn bộ ứng dụng: trường nào không gửi là bị đặt lại. Bản cũ của
`cloudflare-access-console.sh` gửi một thân dựng mới không có `destinations` ⇒ danh sách đích bị thay bằng mỗi
`domain` ⇒ tên miền còn lại (console.tsumind.com hoặc console.tsudev.com) rơi khỏi Access, trạm điều hành mở
công khai. Ở đây: lấy ứng dụng ĐANG CÓ làm gốc, chỉ ghi đè các trường bảo mật cần ép, GIỮ `destinations`,
`policies` (id + precedence) và mọi trường khác; đảm bảo `domain` nằm trong `destinations`.

Lệnh con (đọc JSON từ stdin, in JSON ra stdout; không đụng mạng, không đụng token):

  body   <domain> <otp_idp_id>   stdin = kết quả GET /apps/<id> (hoặc `{}` khi tạo mới)  ⇒ thân để PUT/POST
  verify <domain>                stdin = {"before": <GET trước>, "after": <GET sau>}       ⇒ thoát 1 khi lệch
"""

import json
import sys

# Trường do API sinh ra - không gửi lại.
READ_ONLY = {"id", "uid", "aud", "created_at", "updated_at"}
# Trường đã lỗi thời song song với `destinations`: gửi lại thì API có thể lấy nó thay `destinations` ⇒ bỏ.
LEGACY = {"self_hosted_domains"}

# Trường bảo mật script ÉP giá trị (giữ nguyên ý nghĩa bản cũ).
FORCED = {
    "type": "self_hosted",
    "session_duration": "24h",
    "app_launcher_visible": False,
    "http_only_cookie_attribute": True,
    "same_site_cookie_attribute": "lax",
    "enable_binding_cookie": True,
    "skip_interstitial": True,
}

DEFAULT_NAME = "TsuMIND console"


def _result(doc):
    if isinstance(doc, dict) and isinstance(doc.get("result"), dict):
        return doc["result"]
    return doc if isinstance(doc, dict) else {}


def _uris(app):
    out = []
    for d in app.get("destinations") or []:
        if isinstance(d, dict) and d.get("uri"):
            out.append(d["uri"])
    return out


def build(existing, domain, otp):
    app = {k: v for k, v in _result(existing).items() if k not in READ_ONLY | LEGACY}
    app.update(FORCED)
    app.setdefault("name", DEFAULT_NAME)
    if not app.get("name"):
        app["name"] = DEFAULT_NAME
    # `domain` chính: giữ cái đang có nếu đã có (đổi domain chính không phải việc của script).
    app.setdefault("domain", domain)
    if not app.get("domain"):
        app["domain"] = domain
    dests = [d for d in (app.get("destinations") or []) if isinstance(d, dict)]
    have = {d.get("uri") for d in dests}
    for uri in (app["domain"], domain):
        if uri not in have:
            dests.append({"type": "public", "uri": uri})
            have.add(uri)
    app["destinations"] = dests
    # Policy: giữ id + precedence đang gắn (PUT thiếu `policies` có thể gỡ policy khỏi ứng dụng).
    pols = []
    for p in app.get("policies") or []:
        if isinstance(p, dict) and p.get("id"):
            item = {"id": p["id"]}
            if p.get("precedence") is not None:
                item["precedence"] = p["precedence"]
            pols.append(item)
    if pols:
        app["policies"] = pols
    else:
        app.pop("policies", None)
    if otp:
        app["allowed_idps"] = [otp]
        app["auto_redirect_to_identity"] = True
    else:
        app.setdefault("allowed_idps", [])
        app.setdefault("auto_redirect_to_identity", False)
    return app


def verify(before, after, domain):
    b, a = _result(before), _result(after)
    problems = []
    lost = [u for u in _uris(b) if u not in _uris(a)]
    if lost:
        problems.append("mất destinations: " + ", ".join(lost))
    if domain not in _uris(a) and a.get("domain") != domain:
        problems.append("không còn phủ " + domain)
    if b.get("aud") and a.get("aud") != b.get("aud"):
        problems.append("AUD đổi (console sẽ từ chối mọi phiên)")
    bp = {p.get("id") for p in b.get("policies") or [] if isinstance(p, dict)}
    ap = {p.get("id") for p in a.get("policies") or [] if isinstance(p, dict)}
    if bp - ap:
        problems.append("mất policy: " + ", ".join(sorted(x for x in bp - ap if x)))
    return problems


def main(argv):
    if len(argv) >= 3 and argv[1] == "body":
        otp = argv[3] if len(argv) > 3 else ""
        print(json.dumps(build(json.load(sys.stdin), argv[2], otp), ensure_ascii=False))
        return 0
    if len(argv) == 3 and argv[1] == "verify":
        doc = json.load(sys.stdin)
        problems = verify(doc.get("before") or {}, doc.get("after") or {}, argv[2])
        for p in problems:
            print("LỆCH: " + p, file=sys.stderr)
        return 1 if problems else 0
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))

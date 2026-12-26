"""Chạy một lệnh với token Cloudflare Access TẠM, xong thì thu hồi (HD-0286, ADR-0031 mục 2.3).

Dùng (cloudflare-access-console.sh tự gọi):
  tsu-kv --tai-khoan may-agent-ghi chay cloudflare-tsumind-tao-token -- \\
    python3 -I scripts/access_token_tam.py doc|ghi <lệnh...>

Token con sống tối đa 1 giờ, ghim đúng một tài khoản. `doc` chỉ có quyền đọc. Token gốc bị gỡ khỏi môi trường trước khi
chạy lệnh con; không in giá trị token nào. Bị Ctrl+C hay SIGTERM vẫn thu hồi.
"""
import datetime
import json
import os
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.request

GHIM = "9541f44e84433a32b013ec31bae14848"
API = f"https://api.cloudflare.com/client/v4/accounts/{GHIM}"
NHOM = ("Access: Organizations, Identity Providers, and Groups", "Access: Apps and Policies")
PHAM_VI = "com.cloudflare.api.account"


class Loi(Exception):
    pass


def goi_that(token, method, duong, than=None):
    rq = urllib.request.Request(
        API + duong,
        method=method,
        data=json.dumps(than).encode() if than is not None else None,
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(rq, timeout=30) as r:
            d = json.load(r)
    except urllib.error.HTTPError as e:  # không in thân hay header
        raise Loi(f"HTTP {e.code} ở {method} {duong.split('?')[0]}") from None
    except (urllib.error.URLError, TimeoutError, ValueError):
        raise Loi(f"không gọi được {method} {duong.split('?')[0]}") from None
    if not d.get("success"):
        raise Loi(f"Cloudflare từ chối {method} {duong.split('?')[0]}")
    return d["result"]


def nhom_quyen(ds, che_do):
    """Id của đúng hai nhóm quyền, phạm vi tài khoản. Thiếu hay trùng tên thì dừng."""
    duoi = " Write" if che_do == "ghi" else " Read"
    out = []
    for ten in NHOM:
        khop = [g["id"] for g in ds if g["name"] == ten + duoi and g.get("scopes") == [PHAM_VI]]
        if len(khop) != 1:
            raise Loi(f"không thấy đúng một nhóm quyền {ten + duoi!r}")
        out.append({"id": khop[0]})
    return out


def chay(goc, che_do, lenh, goi=goi_that, cho=time.sleep):
    quyen = nhom_quyen(goi(goc, "GET", "/tokens/permission_groups"), che_do)
    luc = datetime.datetime.now(datetime.timezone.utc)
    ten = f"tsumind-access-tam-{che_do}-{luc:%Y%m%d%H%M%S}"
    het = (luc + datetime.timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
    kq = goi(goc, "POST", "/tokens", {
        "name": ten,
        "expires_on": het,
        "policies": [{"effect": "allow", "permission_groups": quyen,
                      "resources": {f"{PHAM_VI}.{GHIM}": "*"}}],
    })
    try:
        print(f"token tạm {ten} ({che_do}), hết hạn {het}", file=sys.stderr)
        for lan in range(10):  # token mới cần vài giây mới có hiệu lực
            try:
                goi(kq["value"], "GET", "/access/organizations")
                break
            except Loi:
                if lan == 9:
                    raise
                cho(2)
        env = {**os.environ, "CLOUDFLARE_ACCESS_TOKEN": kq["value"], "CLOUDFLARE_ACCOUNT_ID": GHIM}
        env.pop("CLOUDFLARE_API_TOKEN", None)
        return subprocess.run(lenh, env=env, check=False).returncode
    finally:
        try:
            goi(goc, "DELETE", f"/tokens/{kq['id']}")
            print("đã thu hồi token tạm", file=sys.stderr)
        except Loi as e:
            print(f"⚠ CHƯA thu hồi được {ten} ({e}): xoá tay ở Account API Tokens, tự hết hạn {het}", file=sys.stderr)


def dung(so, _khung):
    raise SystemExit(128 + so)


def main(argv):
    if len(argv) < 2 or argv[0] not in ("doc", "ghi"):
        print(__doc__, file=sys.stderr)
        return 2
    goc = os.environ.pop("CLOUDFLARE_API_TOKEN", "")
    if not goc or os.environ.get("CLOUDFLARE_ACCOUNT_ID") != GHIM:
        print("✘ thiếu token gốc hoặc sai tài khoản ghim (bó cloudflare-tsumind-tao-token)", file=sys.stderr)
        return 1
    for s in (signal.SIGTERM, signal.SIGHUP):
        signal.signal(s, dung)
    try:
        return chay(goc, argv[0], argv[1:])
    except Loi as e:
        print(f"✘ {e}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

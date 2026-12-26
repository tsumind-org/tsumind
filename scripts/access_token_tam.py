"""Chạy một lệnh với token Cloudflare Access TẠM, xong thì thu hồi (HD-0286, ADR-0031 mục 2.3).

Dùng (cloudflare-access-console.sh tự gọi):
  tsu-kv --tai-khoan may-agent-ghi chay cloudflare-tsumind-tao-token -- \\
    python3 -I scripts/access_token_tam.py doc|ghi <lệnh...>

Token con sống tối đa 1 giờ, ghim đúng một tài khoản. `doc` chỉ có quyền đọc. Lệnh con không nhận token gốc; không in giá
trị token nào. Ctrl+C, SIGTERM, SIGHUP, SIGQUIT: đợi lệnh con dừng rồi vẫn thu hồi (không giết ngang lúc đang ghi Access).
SIGKILL thì không thu hồi được: tên token đã in ra trước khi tạo, xoá tay hoặc chờ hết hạn. Thu hồi hỏng ⇒ mã thoát 3.
"""
import ctypes
import datetime
import http.client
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


class ChuaThuHoi(Loi):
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
    except (OSError, http.client.HTTPException, ValueError):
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


TIN_HIEU = []


def ghi_nhan(so, _khung):
    """Chỉ ghi nhận, không ném: ném giữa lúc tạo hay thu hồi là để sót token."""
    TIN_HIEU.append(so)


def thu_hoi(goi, goc, id_, cho):
    for lan in range(4):
        try:
            goi(goc, "DELETE", f"/tokens/{id_}")
            return True
        except Loi as e:
            if str(e).startswith("HTTP 404 "):  # lần trước đã xoá nhưng mất phản hồi
                return True
            if lan < 3:
                cho(2)
    return False


def don_theo_ten(goi, goc, ten, cho):
    """Tạo mất phản hồi: tìm token theo tên rồi thu hồi. -> True khi chắc chắn không còn sót."""
    for lan in range(4):
        try:
            ds = goi(goc, "GET", "/tokens?per_page=50")
        except Loi:
            if lan < 3:
                cho(2)
            continue
        if len(ds) >= 50 and all(t["name"] != ten for t in ds):  # có thể nằm ở trang sau
            return False
        return all([thu_hoi(goi, goc, t["id"], cho) for t in ds if t["name"] == ten])
    return False


def tao(goc, che_do, goi, cho):
    quyen = nhom_quyen(goi(goc, "GET", "/tokens/permission_groups"), che_do)
    luc = datetime.datetime.now(datetime.timezone.utc)
    ten = f"tsumind-access-tam-{che_do}-{luc:%Y%m%d%H%M%S}"
    het = (luc + datetime.timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
    print(f"tạo token tạm {ten}, hết hạn {het}", file=sys.stderr)
    try:
        kq = goi(goc, "POST", "/tokens", {
            "name": ten,
            "expires_on": het,
            "policies": [{"effect": "allow", "permission_groups": quyen,
                          "resources": {f"{PHAM_VI}.{GHIM}": "*"}}],
        })
        return ten, kq["id"], kq["value"]
    except Loi:  # mất phản hồi: Cloudflare có thể đã tạo ⇒ tìm theo tên rồi thu hồi
        if not don_theo_ten(goi, goc, ten, cho):
            print(f"⚠ CHƯA chắc đã thu hồi {ten}: kiểm và xoá tay ở Account API Tokens", file=sys.stderr)
            raise ChuaThuHoi("tạo token hỏng, chưa xác nhận được đã thu hồi") from None
        raise


def chay(goc, che_do, lenh, goi=goi_that, cho=time.sleep):
    ten, id_, token = tao(goc, che_do, goi, cho)
    ma = 1
    try:
        for lan in range(10):  # token mới cần vài giây mới có hiệu lực
            try:
                goi(token, "GET", "/tokens/verify")
                goi(token, "GET", "/access/apps")  # quyền có hiệu lực chậm hơn token
                break
            except Loi:
                if lan == 9:
                    raise
                cho(2)
        if not TIN_HIEU:
            env = {**os.environ, "CLOUDFLARE_ACCESS_TOKEN": token, "CLOUDFLARE_ACCOUNT_ID": GHIM}
            env.pop("CLOUDFLARE_API_TOKEN", None)
            ma = subprocess.run(lenh, env=env, check=False).returncode
        if TIN_HIEU:
            ma = 128 + TIN_HIEU[0]
    finally:
        sach = thu_hoi(goi, goc, id_, cho)
        if not sach and sys.exc_info()[0]:  # lỗi đang bay ra: vẫn phải thoát mã 3
            print(f"⚠ CHƯA thu hồi được {ten}: xoá tay ở Account API Tokens", file=sys.stderr)
            raise ChuaThuHoi("token tạm không dùng được và chưa thu hồi được") from None
        print("đã thu hồi token tạm" if sach else f"⚠ CHƯA thu hồi được {ten}: xoá tay ở Account API Tokens", file=sys.stderr)
    return ma if sach else 3


def main(argv):
    if len(argv) < 2 or argv[0] not in ("doc", "ghi"):
        print(__doc__, file=sys.stderr)
        return 2
    goc = os.environ.pop("CLOUDFLARE_API_TOKEN", "")
    if not goc or os.environ.get("CLOUDFLARE_ACCOUNT_ID") != GHIM:
        print("✘ thiếu token gốc hoặc sai tài khoản ghim (bó cloudflare-tsumind-tao-token)", file=sys.stderr)
        return 1
    # Môi trường ban đầu còn token gốc ở /proc/<pid>/environ: cấm tiến trình khác cùng người dùng đọc (PR_SET_DUMPABLE = 4).
    ctypes.CDLL(None).prctl(4, 0, 0, 0, 0)
    for s in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP, signal.SIGQUIT):
        signal.signal(s, ghi_nhan)
    try:
        return chay(goc, argv[0], argv[1:])
    except Loi as e:
        print(f"✘ {e}", file=sys.stderr)
        return 3 if isinstance(e, ChuaThuHoi) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

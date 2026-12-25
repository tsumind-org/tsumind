# RA_QUET.md - Nhật ký rà sâu repo (HD-0061)

> Do `.standards/scripts/gh-ra-quet.sh --sau --cong --ghi-nhat-ky` ghi - KHÔNG sửa tay. Mới nhất ở trên, giữ 30 dòng.
> Hook đầu phiên nhắc `[RQ-dinh-ky]` khi dòng mới nhất quá 3 ngày; cổng tuần của phiên điều phối báo khi quá 14 ngày.
> Quy định: `.standards/docs/SECURITY_BASELINE.md` mục 4.5.1. Mọi vi phạm sửa trong PR riêng hoặc ghi lý do vào `docs/THREAT_MODEL.md`.

| Thời điểm        | Vi phạm | Tóm tắt                                                                                                         |
| ---------------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| 23:15 25/12/2026 | 1       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=0(0) audit=0?(0) gitleaks=0 tsuguard=- phieu_cu=7 nhanh_gop=3`   |
| 17:07 25/12/2026 | 1       | `tsumind-org/tsumind wf=0 cs=5 db=0 ss=0 prbot=0(0) audit=0?(0) gitleaks=0 tsuguard=- phieu_cu=7 nhanh_gop=1`   |
| 02:42 25/12/2026 | 1       | `tsumind-org/tsumind wf=0 cs=6 db=0 ss=0 prbot=0(0) audit=0?(0) gitleaks=0 tsuguard=- phieu_cu=8 nhanh_gop=0`   |
| 14:10 24/12/2026 | 2       | `tsumind-org/tsumind wf=0 cs=6 db=0 ss=0 prbot=0(0) audit=0?(0) gitleaks=1 tsuguard=- phieu_cu=45 nhanh_gop=0`  |
| 10:01 23/12/2026 | 3       | `tsumind-org/tsumind wf=0 cs=10 db=1 ss=0 prbot=3(1) audit=5?(3) gitleaks=0 tsuguard=- phieu_cu=46 nhanh_gop=0` |
| 22:20 17/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=4(0) audit=1(0) gitleaks=0 tsuguard=0 phieu_cu=38 nhanh_gop=0`   |
| 09:02 17/12/2026 | 1       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=4(0) audit=1(0) gitleaks=0 tsuguard=1 phieu_cu=41 nhanh_gop=0`   |
| 14:53 16/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=4(0) audit=1(0) gitleaks=0 tsuguard=0 phieu_cu=41 nhanh_gop=0`   |
| 11:17 15/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=5 db=0 ss=0 prbot=4(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=41 nhanh_gop=25`  |
| 21:46 14/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=5 db=0 ss=0 prbot=4(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=41 nhanh_gop=25`  |
| 18:51 14/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=5 db=0 ss=0 prbot=4(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=41 nhanh_gop=25`  |
| 16:04 14/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=5 db=0 ss=0 prbot=4(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=41 nhanh_gop=25`  |
| 10:39 14/12/2026 | 1       | `tsumind-org/tsumind wf=0 cs=5 db=0 ss=0 prbot=4(0) audit=0(0) gitleaks=0 tsuguard=1 phieu_cu=41 nhanh_gop=25`  |
| 23:10 13/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=0(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=41 nhanh_gop=25`  |
| 20:42 13/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=0(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=43 nhanh_gop=25`  |
| 20:06 13/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=0(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=43 nhanh_gop=25`  |
| 18:39 12/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=4 db=0 ss=0 prbot=0(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=38 nhanh_gop=25`  |
| 20:27 11/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=3 db=1 ss=0 prbot=4(0) audit=3(0) gitleaks=0 tsuguard=0 phieu_cu=34 nhanh_gop=25`  |
| 13:49 10/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=2 db=1 ss=0 prbot=4(0) audit=3(0) gitleaks=0 tsuguard=0 phieu_cu=27 nhanh_gop=25`  |
| 21:42 09/12/2026 | 0       | `tsumind-org/tsumind wf=0 cs=2 db=0 ss=0 prbot=4(0) audit=0(0) gitleaks=0 tsuguard=0 phieu_cu=25 nhanh_gop=25`  |
| 17:36 09/12/2026 | 1       | `tsumind-org/tsumind wf=0 cs=2 db=0 ss=0 prbot=4(0) audit=1(1) gitleaks=0 tsuguard=0 phieu_cu=25 nhanh_gop=25`  |

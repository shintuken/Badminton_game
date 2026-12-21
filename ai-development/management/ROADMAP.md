# Lộ trình dự kiến

| Mốc | Đầu ra | Điều kiện hoàn tất |
|---|---|---|
| Tiếp nhận V2 | Một phiên đọc thử | AI xác định được quyền, trạng thái và công việc đang hoãn |
| Kiểm kê tài liệu | Bảng đối chiếu của Agent 05 | Có nguồn theo SHA và danh sách sai lệch |
| Kế hoạch phiên bản game | Phạm vi và thứ tự task | Product Owner duyệt phạm vi |

Chưa ấn định thời gian, phiên bản game hoặc cấp quyền triển khai. PM bổ sung task ID, ngày mục tiêu và phụ thuộc sau khi chốt.


## V3 — bước kế tiếp
1. QA AV-DIVE trên iPhone/Edge và Online 2 thiết bị; chốt PASS/FAIL từng case trước Production.
2. Khi Product Owner duyệt, xử lý BUG-002 loading model với Fix Bug + Visual theo contract readiness/fallback.
3. Animation/VFX brief và nghiệm thu asset riêng; Documentation đối chiếu từng thay đổi.
4. Chọn nơi lưu trạng thái dùng chung xuyên AI và adapter runtime; test isolated worktree, khóa kỹ thuật và recovery trước khi cho phép nhiều writer song song.

# VISUAL_BIBLE — Quy chuẩn Tạo hình & Tính liên tục

Mỗi tập phim phải xác định **Visual Bible** trước khi viết `scenes.js` để đảm bảo toàn tập đồng nhất.

## 1. Bốn sheet bắt buộc trước khi dựng cảnh
1. **Character Sheet:** ID nhân vật, preset (`classic`, `exec`, `builder`...), màu sắc, phụ kiện (`hat`, `shirt`, `glasses`, `face`), kích thước chuẩn (`size`). Giữ nguyên tạo hình xuyên suốt mọi cảnh.
2. **Environment Sheet:** Bối cảnh từng cảnh (ngoài đường, trong nhà, công viên, sân khấu...), bảng màu/theme, thời điểm (ngày/chiều/đêm), thời tiết.
3. **Prop Sheet:** Danh sách prop từ `stickman list props`, kích thước chuẩn theo `SCALE_RULES.md`, màu nhấn (`a1` vấn đề/cảnh báo, `a2` nhân vật/giải pháp, `a3` phần thưởng/điểm nhấn).
4. **Camera & Composition Reference:** Khung hình (`16:9` hoặc `9:16`), vùng an toàn cho phụ đề (`captions: "pop"` ở vùng dưới `y > 0.78H`), vùng tiêu đề (`y < 0.25H`).

## 2. Quy tắc màu sắc & phong cách
- Không mặc định mọi video dùng cùng 1 theme. Chọn theme phù hợp thể loại:
  - Kể chuyện đời sống / cảm động: `sunset`, `paper`, `light`
  - Giải thích hiện tượng / giáo dục: `light`, `blueprint`, `chalkboard`
  - Hài hước / nhịp nhanh: `light`, `dark`, `neon`
  - Giả tưởng: `dark`, `neon`, hoặc custom theme
- Kiểm tra độ tương phản chữ trên nền (đạt WCAG AA via `stickman check`).

## 3. Tính liên tục giữa các cảnh (Continuity)
- **Trang phục & đồ vật:** Nếu nhân vật đang cầm ví/cặp ở cuối cảnh N thì đầu cảnh N+1 vẫn phải cầm (trừ khi đã cất/trao).
- **Vị trí & hướng di chuyển:** Nhân vật đi ra mép phải ở cảnh N thì nên đi vào từ mép trái ở cảnh N+1 (matching direction).
- **Chuyển cảnh:** Dùng `exit` và `enter` đồng bộ (`wipe-left` ↔ `wipe-left`, `fade` ↔ `fade`).

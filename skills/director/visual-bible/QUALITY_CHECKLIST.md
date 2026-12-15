# QUALITY_CHECKLIST — Checklist Kiểm Tra Trước Khi Render Cuối

Mọi tập phim chỉ được render final sau khi đạt toàn bộ checklist dưới đây (qua `stickman check` + mở xem trực tiếp `snapshots/contact-sheet*.jpg`):

- [ ] **Thể loại & Chế độ logic:** Xác định đúng thể loại (kể chuyện / giải thích hiện tượng / hài hước / giáo dục / giả tưởng) và chế độ (*Realistic Logic* / *Stylized Exaggeration* / *Fictional Rules*).
- [ ] **Tỷ lệ nhân vật & vật thể (`SCALE_RULES`):** Không có vật cầm tay to bằng người hoặc người cao hơn nhà trong cùng mặt phẳng (trừ close-up/cường điệu có chủ đích).
- [ ] **Phối cảnh & Mặt đất (`PERSPECTIVE_RULES`):** Nhân vật đứng trên `sc.groundY` hoặc mặt phẳng đỡ hợp lý; không lơ lửng; nền (`night`, `city`, `road`) không bị cắt cụt khi camera `follow`/`pan`.
- [ ] **Tiếp xúc & Chuyển động (`CHARACTER_ANIMATION`):** Khi nhặt/cầm/đẩy, nhân vật di chuyển tới gần và chạm tay vào vật; không trượt chân hay xuyên vật thể.
- [ ] **Hiệu ứng môi trường (`ENVIRONMENT_ANIMATION`):** Dùng đúng hiệu ứng thời tiết, không dùng nhầm `sc.fx.rain` (thả prop xoay) cho mưa thời tiết.
- [ ] **Tính liên tục (`VISUAL_BIBLE`):** Nhân vật giữ nguyên trang phục/phụ kiện; trạng thái cầm đồ và hướng di chuyển khớp giữa các cảnh nối tiếp.
- [ ] **Nội dung & Khoa học:** Nếu là video giải thích/giáo dục, thông tin chính xác, không bịa đặt số liệu hay làm sai bản chất vì hình minh họa.
- [ ] **Âm thanh & Phụ đề:** Giọng kể rõ hơn nhạc nền; SFX khớp thời điểm hành động; chữ không chồng chéo, không bị cắt mép, đạt WCAG AA.
- [ ] **Kiểm tra kỹ thuật:** `stickman check` báo `Check passed` (0 errors) và đã xem trực tiếp `contact-sheet*.jpg`.

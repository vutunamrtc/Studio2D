# ENVIRONMENT_ANIMATION — Quy chuẩn Hiệu ứng Môi trường

## 1. Phân biệt hiệu ứng mưa thời tiết và mưa đồ vật (BẮT BUỘC)
- **`sc.fx.rain(propName, t0, t1, opts)`** trong `engine/sm-fx.js` là hiệu ứng **thả prop xoay 360° rơi từ trên trời** (dùng cho tài liệu, tiền, lá thư rơi...). **TUYỆT ĐỐI KHÔNG dùng để giả lập mưa thời tiết.**
- **Mưa thời tiết:** phải dùng vệt mưa mảnh (`line`) rơi theo hướng trọng lực (hoặc nghiêng theo góc gió), có nhiều lớp chiều sâu (tiền cảnh nhanh/dài, hậu cảnh mảnh/chậm hơn), và giọt bắn nhỏ khi chạm mặt đất/mái nhà (hoặc dùng `sc.fx.weatherRain(t0, t1, opts)` khi engine cung cấp).

## 2. Các hiệu ứng môi trường & tương tác
| Hiệu ứng | Cách dùng trong Engine | Lưu ý thực tế |
|---|---|---|
| **Mưa** | `raincloud` + vệt mưa nghiêng/thẳng + splash chạm đất | Phối hợp ánh sáng dịu/u ám và SFX mưa/sấm nếu có; nhân vật che ô (`umbrella`) hoặc phản ứng |
| **Gió** | Nghiêng góc mưa, cây/lá lắc nhẹ (`wobble`), `clouds({ drift: true })` | Hướng gió phải thống nhất cho cả mây, mưa và cây |
| **Mây** | `sc.env.clouds({ n, drift: true, speed })` | Trôi ngang chậm, cùng hướng |
| **Khói / Bụi** | `sc.fx.smoke(x, y, t0, t1)` / `sc.fx.puff(x, y, t)` | Khói bay lên (`smoke`), bụi tung ra tại điểm va chạm/bước chạy (`puff`) |
| **Lửa / Tia lửa** | `sc.prop("fire")` + `flicker`/`pulse` hoặc `sparkle`/`burst` | Đặt đúng nguồn cháy |
| **Sóng / Nước** | `sc.env.ocean()` | Sóng dao động ngang nhẹ liên tục |
| **Chuyển ngày/đêm** | `sc.env.night({ wide: true })` / `sun` | Đảm bảo phủ đủ `x0..x1` nếu camera di chuyển |

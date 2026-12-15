# REAL_WORLD_RULES — Quy định Logic Thế Giới

Nguyên tắc cốt lõi: *Hình ảnh có thể cách điệu 2D, nhưng không được vô tình phá vỡ logic, tỷ lệ và quy luật tự nhiên. Mọi cường điệu hoặc phá cách phải là dụng ý nghệ thuật có chủ đích.*

## 1. Ba chế độ logic
| Chế độ | Khi nào dùng | Yêu cầu |
|---|---|---|
| **Realistic Logic** (mặc định) | Kể chuyện đời sống, giải thích hiện tượng, giáo dục, sinh hoạt thường ngày | Tuân thủ trọng lực, tiếp xúc, tỷ lệ, phối cảnh, liên tục thời gian–không gian |
| **Stylized Exaggeration** | Hài hước, nhấn mạnh cảm xúc/khoảnh khắc tạo lực | Phải nhận biết là cường điệu; không làm sai lệch kiến thức khoa học; sau khoảnh khắc nhấn mạnh phải quay về trạng thái hợp lý |
| **Fictional Rules** | Truyện giả tưởng / thế giới có luật riêng | Khai báo luật thế giới trước khi dựng cảnh; giữ nhất quán xuyên suốt tập; không trình bày chi tiết giả tưởng như sự thật khoa học |

## 2. Trọng lực, chuyển động và quán tính
- Mọi vật không có lực nâng phải rơi theo phương thẳng đứng xuống mặt phẳng đỡ (`groundY` hoặc mặt bàn/ghế).
- Vật nặng rơi nhanh, dứt khoát (`power2.in`); vật nhẹ có thể lắc/trôi nhẹ nhưng vẫn hướng xuống.
- Nhân vật nhảy (`jumpTo`, `hop`) hoặc ngã (`fall`) phải có pha chuẩn bị/lên/xuống chạm đúng mặt đất.

## 3. Tiếp xúc, va chạm và tương tác đồ vật
- **Nhặt / đặt đồ:** Nhân vật phải bước tới gần vật (`walkTo`) trước khi cúi (`kneel`/`pose`) và chạm tay (`reach`/`handPos`) vào vật. Không tự hút vật từ xa nếu không phải Fictional Rules.
- **Cầm / đẩy / kéo:** Vật được cầm (`hold`) phải nằm tại vị trí tay; vật bị đẩy/kéo (`push`/`pull`) phải di chuyển cùng hướng và cùng nhịp với lực tay.
- **Không xuyên vật thể:** Nhân vật không đi xuyên tường, bàn, xe đang đứng chắn, trừ khi chuyển sang layer khác với phối cảnh rõ ràng (đi phía sau hoặc phía trước).

## 4. Ánh sáng, bóng và thời tiết
- Ánh sáng và thời tiết không được mâu thuẫn giữa các cảnh nối tiếp cùng thời điểm (ví dụ cảnh 1 đang mưa tối thì cảnh 2 ngay sau đó không thể nắng gắt nếu chưa qua chuyển tiếp thời gian).
- Không dùng hiệu ứng thả đồ vật (`sc.fx.rain`) thay cho mưa thời tiết.

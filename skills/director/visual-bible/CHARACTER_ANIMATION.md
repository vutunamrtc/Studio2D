# CHARACTER_ANIMATION — Quy chuẩn Chuyển động Nhân vật

## 1. Nguyên tắc cơ bản
- **Thứ tự thời gian (Chronological):** Mọi hành động của cùng 1 nhân vật phải lên lịch tăng dần theo thời gian (`t`). Không gọi hành động sau ở thời điểm nhỏ hơn hành động trước.
- **Đứng, đi, chạy:** Dùng `walkTo`, `runTo`, `sneakTo` thay cho `moveTo` để có chu kỳ bước chân, tránh lỗi trượt chân trên mặt đất.
- **Cúi, nhặt, đặt đồ:**
  1. Di chuyển tới sát vị trí vật (`walkTo(objX - offset, t)`).
  2. Cúi xuống (`kneel` hoặc `pose("crouch")`) + vươn tay (`reach` tới vị trí vật).
  3. Gắn vật vào tay (`hold` hoặc `moveTo` theo tay) rồi mới đứng dậy (`standUp`).
- **Đẩy / kéo / ném:** Dùng `push`, `pull`, `throw` đồng bộ với chuyển động của vật thể đích.
- **Mất thăng bằng, ngã & đứng dậy:** `stumble` → `fall` → `getUp`. Không chuyển đột ngột từ `lie` sang `walkTo` mà không có `getUp` hoặc `standUp`.

## 2. Biểu cảm & giao tiếp
- Bật `face: "dots"` để dùng `emote("happy"|"grin"|"neutral"|"surprised"|"worried"|"sad", t)` và `blink`/`blinks`.
- Hướng nhìn (`facing: 1 | -1`, `lookAt(x, y, t)`) phải khớp với đối tượng đang tương tác hoặc đang nói tới.
- Chỉ tay (`point(x, y, t)`), vươn tay (`reach(x, y, t)`): luôn truyền đúng tọa độ của vật thể/biểu đồ mục tiêu.

## 3. Nhịp chuẩn bị – hành động – kết thúc
- Tránh để nhân vật đứng bất động hoàn toàn > 3 giây khi đang kể về hành động: chèn `nod`, `blink`, `talk`, `lookAt`, `pose("explainA")` hoặc chuyển góc máy nhẹ (`camera.push`).
- Chú ý `celebrate()` tự trả về `stand` sau +1.0s; nếu nối tiếp pose khác ngay sau đó, truyền `{ hold: true }`.

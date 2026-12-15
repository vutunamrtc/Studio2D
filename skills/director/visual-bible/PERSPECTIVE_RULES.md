# PERSPECTIVE_RULES — Quy chuẩn Phối cảnh & Chiều sâu 2D

Engine Stickman Kino là 2D phẳng, do đó chiều sâu được mô phỏng qua **layer**, **tỷ lệ kích thước (scale)** và **vị trí theo trục Y**.

## 1. Thứ tự Layer chuẩn
1. `world` (xa nhất): bầu trời, núi, mây, cây hậu cảnh, nhà/tòa nhà xa, mặt đường.
2. `back`: đồ vật phía sau nhân vật (ghế, bàn, cửa, tường).
3. `figures`: nhân vật chính/phụ.
4. `front`: đồ vật phía trước nhân vật (tiền cảnh, vật cầm tay che thân, giọt mưa tiền cảnh).
5. `ui`: chữ tiêu đề, nhãn giải thích, sơ đồ HUD (không bị camera pan/zoom làm trôi).
6. `top`: chuyển cảnh (`enter`/`exit`), hiệu ứng flash.

## 2. Mặt đất & Đường chân trời
- `sc.groundY` là mặt phẳng đứng chuẩn (`80%` chiều cao ở 16:9, `74%` ở 9:16).
- **Chân nhân vật:** `y` của `sc.figure` là vị trí bàn chân — mặc định luôn đặt trên `sc.groundY` (hoặc mặt phẳng đỡ như bậc thang, ghế). Không để nhân vật lơ lửng.
- **Vật đặt trên đất:** `y = sc.groundY - size * 0.42` (tùy hình dáng prop, kiểm tra trực quan qua `snapshot` để vật chạm đúng vạch đất).
- **Vật ở hậu cảnh (xa hơn):** đặt chân vật gần đường chân trời hoặc phía trên `sc.groundY` một chút với kích thước nhỏ hơn và độ mờ/màu `muted` để tạo cảm giác xa.

## 3. Camera & Pan/Follow
- Khi dùng `sc.camera.follow(figure, ...)` hoặc `pan`: mọi phần tử nền (`ground`, `road`, `city`, `night`...) phải phủ rộng hơn quãng đường di chuyển (`x0`, `x1` hoặc `wide: true`) để không lộ khoảng trống cắt ngang khung hình.
- Không zoom quá sát (`zoom > 1.4`) làm vỡ bố cục chữ `ui` hoặc đẩy nhân vật ra ngoài khung.

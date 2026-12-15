# SCALE_RULES — Quy chuẩn Tỷ lệ & Hệ quy chiếu

Không tạo kích thước nhân vật, nhà, cây và đạo cụ độc lập. Mọi đối tượng trong cùng bối cảnh phải tuân theo một hệ quy chiếu thống nhất.

## 1. Hệ quy chiếu đời thường (tham khảo)
| Đối tượng | Kích thước thực tế | Tỷ lệ so với người (1.7m = 1.0x) |
|---|---|---|
| Người trưởng thành (`figure`) | 1.65 – 1.75 m | **1.00x** |
| Trẻ em (`kid`) | 1.1 – 1.3 m | **0.70x** |
| Cửa ra vào | ~2.0 m | **1.18x** |
| Bàn làm việc / bàn ăn | 0.75 m | **0.44x** |
| Ghế ngồi (mặt ghế) | 0.45 m | **0.26x** |
| Xe hơi (`car` chiều cao) | ~1.5 m | **0.88x** (dài ~2.5x) |
| Cây xanh (`tree`) | 3.0 – 5.0 m | **1.8x – 2.9x** |
| Nhà 1–2 tầng (`house`) | 3.5 – 6.0 m | **2.0x – 3.5x** |
| Đồ cầm tay (`wallet`, `phone`, `coffee`) | 0.12 – 0.25 m | **0.08x – 0.15x** |
| Cặp / hộp đồ nghề (`briefcase`, `toolbox`) | 0.35 – 0.45 m | **0.22x – 0.28x** |

## 2. Quy đổi sang đơn vị Engine (`size` theo `px`)
- Đặt `pxPerMeter` theo khung hình và góc quay:
  - **Cảnh toàn / ngoài phố (chứa nhà, cây):** `figureSize = 240–300` (`~150–175 px/m`) để nhà (`size: 520–750`) và cây (`size: 420–600`) lớn hơn nhân vật một cách hợp lý, không bị hiện tượng người cao hơn nhà.
  - **Cảnh trung (9:16 portrait tập trung nhân vật):** `figureSize = 380–420` (`~230 px/m`). Khi dùng `figureSize = 400`, nếu có nhà/tòa nhà phía sau thì đặt `layer: "world"` ở xa (phối cảnh hậu cảnh) với ghi chú rõ chiều sâu, hoặc tăng `house` lên `560–720` nếu đứng cùng mặt phẳng.
  - **Đồ cầm tay nhỏ (`wallet`, `phone`, `cup`):** khi nằm trên tay hoặc trên đất cùng mặt phẳng với nhân vật (`figureSize = 400`), dùng `size = 55–85` (không dùng `170–200` khiến ví to bằng thân người, trừ khi là cảnh **cận cảnh / Stylized insert**).

## 3. Ngoại lệ có chủ đích
- Khi muốn phóng đại một vật nhỏ (ví dụ mở ví thấy tiền/thẻ căn cước), dùng **cảnh cận (close-up)** hoặc **khung phóng đại tách biệt** thay vì để chiếc ví khổng lồ nằm cạnh nhân vật ở cảnh toàn.

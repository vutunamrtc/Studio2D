# Reconstruction Visual Comparison Report

- **Reference Video**: `How_You_Invented_Electricity_4cd85ad4.mp4` (1080×1920, 30fps, 69.53s)
- **Reconstructed Video**: `reconstructed-video.mp4` (540×960, 30fps, 69.50s)
- **Duration Delta**: 0.03s · **FPS Delta**: 0
- **Mean SSIM**: 0.548 · **Mean PSNR**: 14.46 dB · **Color Histogram Similarity**: 75.1%
- **Composite Visual Alignment**: **69%**

## Timestamped Frame Comparison

| Time | SSIM | PSNR (dB) | Color Match | Luma Delta | Category | Notes |
|---|---|---|---|---|---|---|
| 4.33s | 0.531 | 14.89 | 97% | 0.9% | `aligned` | Bố cục, màu sắc và ánh sáng đồng bộ tốt với khung hình tham chiếu. |
| 12.98s | 0.578 | 15.23 | 62% | 7.5% | `blueprint_mismatch` | Phân bố bảng màu lệch nhẹ (cosine 62%) |
| 21.63s | 0.584 | 15.66 | 89% | 3.6% | `aligned` | Bố cục, màu sắc và ánh sáng đồng bộ tốt với khung hình tham chiếu. |
| 30.28s | 0.61 | 14.66 | 33% | 6.2% | `blueprint_mismatch` | Phân bố bảng màu lệch nhẹ (cosine 33%) |
| 38.93s | 0.603 | 14.03 | 46% | 8.5% | `blueprint_mismatch` | Phân bố bảng màu lệch nhẹ (cosine 46%) |
| 47.58s | 0.492 | 14.64 | 99% | 2.6% | `aligned` | Bố cục, màu sắc và ánh sáng đồng bộ tốt với khung hình tham chiếu. |
| 56.23s | 0.549 | 13.37 | 98% | 4.1% | `aligned` | Bố cục, màu sắc và ánh sáng đồng bộ tốt với khung hình tham chiếu. |
| 64.88s | 0.438 | 13.2 | 78% | 6.4% | `aligned` | Bố cục, màu sắc và ánh sáng đồng bộ tốt với khung hình tham chiếu. |

## Categorized Findings & Suggested Corrections

- **[blueprint_mismatch]** Mức tương đồng màu trung bình đạt 75%. → *Chỉnh màu tường/sàn hoặc cường độ ánh sáng hổ phách trong theme warm-diorama.*
- **[uncertain_source_analysis]** SSIM cấu trúc trung bình 0.548 (phản ánh khác biệt hình học giữa hoạt hình dựng sẵn 3D thủ công và hình khối procedural). → *Bổ sung ảnh PNG sprite hoặc tinh chỉnh tọa độ camera/đạo cụ trong Blueprint.*

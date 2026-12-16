# Reconstruction Visual Comparison Report

- **Reference Video**: `How_You_Invented_Electricity_4cd85ad4.mp4` (1080×1920, 30fps, 69.53s, 845 kbps)
- **Reconstructed Video**: `reconstructed-video.mp4` (1080×1920, 30fps, 69.53s, 6275 kbps)
- **Duration Delta**: 0s · **FPS Delta**: 0 · **Resolution Match**: YES
- **Scene Cuts (>0.15)**: Reference=19 · Reconstructed=27
- **Mean SSIM**: 0.442 · **Mean PSNR**: 10.85 dB · **Color Histogram Similarity**: 30.2% · **Mean Luma Delta**: 22.7%
- **Composite Visual Alignment**: **44%**

## Timestamped Frame Comparison

| Time | SSIM | PSNR (dB) | Color Match | Luma Delta | Category | Notes |
|---|---|---|---|---|---|---|
| 4.33s | 0.417 | 11.89 | 41% | 14.8% | `render_defect` | Phân bố bảng màu lệch nhẹ (cosine 41%); Cấu trúc bố cục khung hình khác đáng kể (SSIM 0.417) |
| 12.98s | 0.425 | 10.09 | 16% | 30.2% | `blueprint_mismatch` | Độ sáng trung bình chênh 30.2%; Phân bố bảng màu lệch nhẹ (cosine 16%) |
| 21.64s | 0.486 | 4.91 | 3% | 65.5% | `blueprint_mismatch` | Độ sáng trung bình chênh 65.5%; Phân bố bảng màu lệch nhẹ (cosine 3%) |
| 30.29s | 0.478 | 12.89 | 39% | 9.1% | `blueprint_mismatch` | Phân bố bảng màu lệch nhẹ (cosine 39%) |
| 38.94s | 0.498 | 12.92 | 35% | 7.4% | `blueprint_mismatch` | Phân bố bảng màu lệch nhẹ (cosine 35%) |
| 47.60s | 0.389 | 12.27 | 20% | 20.1% | `render_defect` | Độ sáng trung bình chênh 20.1%; Phân bố bảng màu lệch nhẹ (cosine 20%); Cấu trúc bố cục khung hình khác đáng kể (SSIM 0.389) |
| 56.25s | 0.446 | 10.36 | 57% | 16.7% | `blueprint_mismatch` | Độ sáng trung bình chênh 16.7%; Phân bố bảng màu lệch nhẹ (cosine 57%) |
| 64.91s | 0.396 | 11.44 | 29% | 17.6% | `render_defect` | Độ sáng trung bình chênh 17.6%; Phân bố bảng màu lệch nhẹ (cosine 29%); Cấu trúc bố cục khung hình khác đáng kể (SSIM 0.396) |

## Categorized Findings & Suggested Corrections

- **[blueprint_mismatch]** Mức tương đồng màu trung bình đạt 30%. → *Chỉnh màu tường/sàn hoặc cường độ ánh sáng hổ phách trong theme warm-diorama.*
- **[uncertain_source_analysis]** SSIM cấu trúc trung bình 0.442 (phản ánh khác biệt hình học giữa hoạt hình dựng sẵn 3D thủ công và hình khối procedural). → *Bổ sung ảnh PNG sprite hoặc tinh chỉnh tọa độ camera/đạo cụ trong Blueprint.*

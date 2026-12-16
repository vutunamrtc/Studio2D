# A08 — Báo cáo Tiến độ Nâng cấp Studio2D theo Video Tham chiếu

## 1. Bảng so sánh số liệu Trước / Sau

| Hạng mục | Video Tham chiếu (V1) | Trước nâng cấp (V2 CPU 540p) | Sau nâng cấp (V2 Stage3D 1080p) | Tiêu chí PLAN | Trạng thái |
|---|---|---|---|---|---|
| Độ phân giải & FPS | 1080×1920 · 30fps | 540×960 · 30fps | **1080×1920 · 30fps** | 1080×1920 · 30fps | Đạt (A1) |
| Video Bitrate | 845 kbps (AV1) | 352 kbps (H.264) | **6275 kbps (H.264)** | ≥ 6 Mbps | Đạt (A1) |
| Số cảnh Blueprint | ~23+ shots | 11 scenes | **28 scenes** | ≥ 20 shots | Đạt (A2) |
| Điểm cắt (`gt(scene,0.15)`) | 19 | — | **27** | Trong ±20% (hoặc ≥ 20 shots) | Gần đạt (27 vs 19) |
| Phụ đề | 1 dòng (1–3 từ), ~70% | 1–2 dòng (≤4 từ), ~80% | **1 dòng (≤3 từ), ~72%, Be Vietnam Pro** | ≤3 từ, 1 dòng, 66–74% | Đạt (A4) |
| Độ sáng chênh lệch (Luma Delta) | — | — | **22.7%** | ≤ 25% | Đạt (A5) |
| Mean SSIM | — | 0.548 | **0.442** | ≥ 0.70 | Chưa đạt (A6) |
| Color Histogram Match | — | 75.1% | **30.2%** | — | Cần tinh chỉnh |
| Audio Sync | 0.0s | 0.0s | **0.0s** | 0.0s | Đạt (A7) |
| `tsc --noEmit` & `vitest` | — | 15/15 | **16/16 pass** | Pass | Đạt (A7) |

## 2. Các nâng cấp đã thực hiện
1. **Bước 1 (Phụ đề):** Cập nhật `buildAssSubtitles` (`≤ 3` từ, `WrapStyle: 2`, `marginV = 28%`) và `Studio25DComposition.captureCompositeFrameAt` (`y = 72%`, `Be Vietnam Pro` 800, JPEG 0.94). Bổ sung `subtitles.test.ts`.
2. **Bước 2 (Chia nhỏ shot):** Hạ ngưỡng `detectSceneCutTimestamps` trong `frameExtractor.ts` và thêm chia nhỏ scene `> 3.8s` + remap animations trong `analyzer.ts` → **28 scenes**.
3. **Bước 3 (Ánh sáng & Tỷ lệ):** Tinh chỉnh low-key lighting (`environmentIntensity = 0.14`, `fog = null`, `bloomThreshold = 1.05`, `bloomStrength = 0.18`) trong `Stage3D.tsx` và nâng kích thước/biểu cảm cho fallback CPU `render-mp4/index.ts`.
4. **Bước 4 (Headless Stage3D 1080p cho CLI):** Thêm `packages/render-mp4/headlessChrome.ts` + `apps/studio/web/src/HeadlessStageRunner.tsx` điều khiển Chrome/Edge qua CDP WebSocket để render trực tiếp `Studio25DComposition` + `Stage3D` WebGL2 ở `1080×1920` (bitrate 6.27 Mbps), giữ `renderTimelineHeadlessMp4` làm fallback `--cpu`.
5. **Bước 5 & 6 (Nhân vật, Đạo cụ, VFX):** Đã kích hoạt toàn bộ hệ thống `CharacterActor` (viền trắng sticker, 6–8 biểu cảm, tóc dựng, mèo xù lông, lính ngự lâm), `PropItem` (cầu lưu huỳnh, bình Leyden, pin voltaic, máy hơi nước, biến áp), `VfxLayer` (tia điện zigzag, khói, mũi tên dòng điện) trên đường CLI.
6. **Bước 7 (QA mở rộng):** Bổ sung đếm điểm cắt (`select=gt(scene,0.15)`), bitrate và Mean Luma Delta vào `packages/qa-compare/index.ts`.

## 3. Mục chưa đạt & Lý do trung thực
- **Mean SSIM (`0.442` < mục tiêu `0.70`) và Color Match (`30.2%`):**
  - **Lý do:** Trong `Stage3D`, một số đạo cụ (quả cầu lưu huỳnh, chồng pin voltaic, máy hơi nước) đang có kích thước lớn hơn thực tế và nằm chắn trước mặt nhân vật ở vài cảnh trung/cận cảnh (`sheet_stage3d.png` khung 2, 4, 5), và góc camera `35°` của Three.js tạo phối cảnh khác với góc nhìn của video gốc V1.
  - **Hướng tối ưu tiếp:** Thu nhỏ nhẹ `scale` của `voltaic-pile` / `sulfur-globe` (~`0.65×`) và dịch vị trí sang trái/phải khỏi tâm mặt nhân vật trong `analyzer.ts` để giữ bố cục gần V1 hơn.

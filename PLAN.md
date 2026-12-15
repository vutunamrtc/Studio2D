# Studio2D — Kế hoạch xây dựng chi tiết

## 1. Cấu trúc thư mục đã tạo & thành phần đã copy sẵn
- `packages/core/`: `prng.ts` (đã copy). Sẽ bổ sung `schemas.ts`, `timeline.ts`.
- `packages/director/`: Chứa `mdParser.ts` (đọc `.md` + YAML frontmatter tùy chọn) & `storyboardCompiler.ts` (tự sinh scene/camera/nhịp 2.5D).
- `packages/audio/`: `viNormalizer.ts`, `wav.ts`, `localTtsService.ts`, `ffmpegService.ts` (đã copy).
- `packages/critic/`: Kiểm tra Gate (safe-zone `9:16` / `16:9`, tương phản, tràn chữ) + xuất Contact Sheet PNG.
- `engines/renderer-2d/`: Engine 2D & 2.5D duy nhất (HTML/SVG + GSAP + Headless Chrome + FFmpeg pipe).
- `services/tts-vieneu/`: `VieNeu-TTS` local + `.venv` + voices (đã copy đầy đủ).
- `apps/studio/`: `server/publishService.ts`, `server/renderJobManager.ts` (đã copy) + Express API + Web UI gọn + CLI.
- `assets/fonts/`: `Be Vietnam Pro` & `JetBrains Mono` (đã copy).
- `skills/`: `DIRECTOR_SKILL.md`, `visual-bible/*`, `RUBRIC-blank.md`, `MASTER_SYSTEM.md` (đã copy).

---

## 2. Lộ trình triển khai tiếp theo (chờ bạn duyệt)

### Phase 1 — Khởi tạo & Chuẩn hóa Lõi (`packages/core`, `packages/audio`)
1. Cài dependencies (`npm install`) trong `Studio2D` và kiểm tra `services/tts-vieneu` trỏ đúng đường dẫn mới.
2. Viết `packages/core/schemas.ts`:
   - Hỗ trợ `aspectRatio`: `'9:16'` (`1080×1920`) và `'16:9'` (`1920×1080`).
   - Schema `Character` hỗ trợ 2 chế độ: **SVG Rig** (`cartoon` / `chibi` / `stickman`) và **PNG Sprite** (`idle`, `talk`, `happy`, `sad`...).
   - Schema `Background` hỗ trợ **SVG 2.5D dựng sẵn** + **ảnh nền PNG/JPG parallax**.
   - Schema `Script`, `Storyboard`, `Timeline` (khóa thời lượng theo file WAV thực tế).
3. Tinh gọn `packages/audio/ffmpegService.ts` & `localTtsService.ts` (bỏ code thừa của Remotion/Pixi, giữ trộn âm `-14 LUFS`, `.srt`, cache WAV).

### Phase 2 — Bộ đọc kịch bản `.md` & Compiler (`packages/director`)
1. Viết `mdParser.ts`:
   - Đọc file `.md` tự nhiên (tự nhận biết frontmatter YAML `aspect`, `music`, `voices`, `style` nếu có; không có thì tự suy luận mặc định).
   - Parse các cảnh (`## Cảnh 1 ...`), bối cảnh, mô tả hành động, và lời thoại (`Nhân vật: nội dung`).
2. Viết `storyboardCompiler.ts`:
   - Tự động gán ID nhân vật, giọng đọc phù hợp giới tính, vị trí đứng (`left`/`center`/`right`), chuyển động camera 2.5D (`pan`, `zoom`, `parallax`), và chuyển cảnh mặc định.

### Phase 3 — Engine Render 2D & 2.5D (`engines/renderer-2d`)
1. Xây dựng Stage HTML/SVG + GSAP deterministic (`seek(timeMs)`):
   - 5 lớp 2.5D parallax: Sky → Far BG → Midground → Characters/Props → Foreground → Caption/HUD.
   - Bộ dựng nhân vật **Vector SVG Rig** (3 style: `cartoon`, `chibi`, `stickman`) + bộ load **PNG tách nền** + lip-sync theo RMS envelope.
   - Bộ render bối cảnh **SVG 2.5D** mẫu + loader **ảnh nền PNG/JPG** tự tách lớp parallax.
2. Runner xuất **Gate Contact Sheet** (1 ảnh/shot) và **Render từng shot** thành MP4 (cache từng shot, sửa shot nào chỉ render lại shot đó).

### Phase 4 — Web Studio & CLI (`apps/studio`)
1. Server Express gọn: quản lý project trong `workspace/`, chạy TTS local, chạy Gate, chạy Render queue, hỗ trợ `publishService` (YouTube/TikTok).
2. Web UI tối giản 4 bước:
   - Nạp/Dán file `.md` → Chọn `9:16` / `16:9` & nhân vật → Chạy TTS local → Xem Gate từng cảnh & Xuất video.
3. Tạo `start-local.bat`, `start-tts.bat` và CLI `studio2d` cho AI Agent gọi tự động.

### Phase 5 — Kiểm thử & Đóng gói Skill (`skills/`)
- Viết unit test cho `mdParser`, `timeline`, `audio`, và render thử 1 video ngắn `9:16` + 1 video `16:9` hoàn chỉnh.

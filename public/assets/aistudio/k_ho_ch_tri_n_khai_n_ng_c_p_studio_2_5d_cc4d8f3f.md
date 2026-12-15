# Studio 2.5D — Kế hoạch Triển khai Chi tiết (IMPLEMENTATION_PLAN)

> **Mục đích:** Tài liệu hướng dẫn thực thi từng bước (step-by-step) để nâng cấp repo `Studio2D` sang kiến trúc **Studio 2.5D (Remotion + React Three Fiber)** mà không làm gián đoạn pipeline biên dịch kịch bản `.md` và TTS hiện có.

---

## 1. Chiến lược chuyển đổi (Strangler Fig Pattern)

Thay vì xóa bỏ toàn bộ mã nguồn cũ, ta giữ nguyên các module đang chạy tốt và bổ sung engine render mới song song:
- **Giữ lại & Mở rộng:** `mdParser.ts`, `schemas.ts`, `services/tts-vieneu`, `ffmpegMix.ts`.
- **Xây mới:** `apps/remotion-studio` (thay thế dần `engines/renderer-2d/stageHtml.ts` và vòng lặp chụp ảnh Playwright).
- **Cầu nối duy nhất:** File `timeline.json` (được validate bằng Zod). CLI chỉ cần xuất ra `timeline.json` + file âm thanh `.wav`, sau đó truyền vào Remotion để render `.mp4`.

---

## 2. Chuẩn bị môi trường (Prerequisites)

- **Node.js:** `>= 20.x` (hỗ trợ tốt Remotion 4.x và ESM).
- **Package Manager:** `pnpm` (khuyến nghị dùng workspace để chia sẻ `packages/compiler` và `apps/remotion-studio`).
- **FFmpeg:** Đã cài đặt trong `PATH` hệ thống.
- **GPU / Graphics:** Máy có GPU hỗ trợ Vulkan/Metal/DirectX (để chạy Chromium `--gl=angle`), tránh dùng SwiftShader CPU.
- **Python (cho Phase 4 - Lip-sync/Captions):** Python 3.10+ để chạy `whisperx` (tùy chọn).

---

## 3. Lộ trình triển khai theo từng Sprint

### Sprint 1: Khởi tạo Remotion Studio & Cầu nối dữ liệu (Ngày 1–2)

**Mục tiêu:** Chạy được lệnh CLI từ file `.md` -> sinh `timeline.json` -> Remotion render ra file `.mp4` cơ bản.

- **Task 1.1: Khởi tạo ứng dụng Remotion**
  - Tạo thư mục `apps/remotion-studio`.
  - Cài đặt các gói lõi:
    ```bash
    pnpm add remotion @remotion/cli @remotion/renderer @remotion/three @remotion/captions
    pnpm add three @types/three @react-three/fiber @react-three/drei @react-three/postprocessing postprocessing
    pnpm add zod
    ```
  - Cấu hình `remotion.config.ts` với `Config.setChromiumOpenGlRenderer('angle')` và `Config.setVideoImageFormat('jpeg')` (tăng tốc render).

- **Task 1.2: Chuẩn hóa Contract `timeline.json`**
  - Tách `schemas.ts` vào `packages/compiler/src/schemas.ts` để cả CLI và Remotion cùng import.
  - Bổ sung các trường 2.5D vào Zod Schema (có giá trị mặc định để tương thích ngược với kịch bản cũ):
    - `aspect`: `'9:16' | '16:9' | '1:1'`
    - `theme`: `string` (mặc định `'science-lab'`)
    - `layout`: `'diorama-room' | 'flyout-world' | 'split-compare' | 'infographic-stage'`
    - `camera`: `{ preset, from: [x,y,z], to: [x,y,z], fov, dof }`
    - `actors`: `Array<{ id, type, position: [x,y,z], scale, emotion, visemes }>`
    - `props`: `Array<{ id, model, position: [x,y,z], rotation, scale }>`
    - `vfx`: `Array<{ type, target, startFrame, endFrame }>`

- **Task 1.3: Tích hợp lệnh `render` vào CLI**
  - Cập nhật `apps/studio/cli.ts`, thêm lệnh:
    ```bash
    studio render <file.md> --engine remotion --aspect 9:16 --preset draft-540p|final-1080p
    ```
  - Luồng xử lý trong CLI:
    1. Parse `.md` -> `timeline.json`.
    2. Chạy TTS (`tts-vieneu`) -> xuất audio theo từng câu thoại -> tính chính xác `durationInFrames` cho từng cảnh.
    3. Gọi `bundle()` và `renderMedia()` từ `@remotion/renderer` với `inputProps: { timeline }`.

- **Nghiệm thu Sprint 1:** Chạy 1 lệnh CLI xuất ra video `.mp4` 10 giây có nền 3D cơ bản và âm thanh khớp thời lượng, mở được trên `pnpm --filter remotion-studio studio`.

---

### Sprint 2: Lõi Sân khấu 2.5D & Nhân vật Sticker (Ngày 3–5)

**Mục tiêu:** Đạt được chất lượng thị giác 2.5D Diorama và chuyển động nảy (Squash & Stretch) giống video mẫu.

- **Task 2.1: Xây dựng `<Stage3D />` (`apps/remotion-studio/src/stage/Stage3D.tsx`)**
  - Dùng `<ThreeCanvas>` từ `@remotion/three` với `shadows="soft"`.
  - Thiết lập hệ thống đèn theo preset: `ambientLight`, `directionalLight` (bật `castShadow`), và danh sách `pointLight` động theo kịch bản.

- **Task 2.2: Xây dựng `<CameraRig />` (`apps/remotion-studio/src/stage/CameraRig.tsx`)**
  - Tính toán vị trí camera thuần theo `useCurrentFrame()`.
  - Cài đặt các preset chuyển động:
    - `push-in` / `pull-out`: Nội suy mượt bằng `spring()` hoặc `Easing.inOut(Easing.cubic)`.
    - `flyout`: Di chuyển theo đường cong `THREE.CatmullRomCurve3` từ cận cảnh bàn làm việc lên toàn cảnh khu phố.
    - `shake`: Rung camera deterministic bằng `random('shake-' + frame)` khi có sự kiện giật điện/va chạm.

- **Task 2.3: Xây dựng `<CharacterActor />` (`apps/remotion-studio/src/stage/CharacterActor.tsx`)**
  - Render nhân vật 2D (PNG/SVG) lên `PlaneGeometry` đặt tại tọa độ `[x, y, z]`.
  - **Custom GLSL Shader:**
    - Tự động vẽ viền trắng sticker (`outlineWidth`, `outlineColor`) quanh vùng alpha > 0.1.
    - **Cylindrical Billboarding:** Chỉ xoay theo trục Y hướng về camera (giữ nhân vật đứng thẳng khi camera bay lên cao).
    - **Shadow Casting:** Gắn `customDepthMaterial` với `alphaTest: 0.5` để nhân vật 2D đổ bóng đúng hình dáng xuống sàn 3D.
  - **Chuyển động nhân vật:**
    - Bật nảy khi xuất hiện hoặc đổi biểu cảm bằng `spring()` (scale X/Y ngược pha nhau để tạo Squash & Stretch).
    - Chuyển động giật nhịp 12fps (`Math.floor(frame / 2.5)`) khi nói để tạo cảm giác hoạt hình thủ công.

- **Nghiệm thu Sprint 2:** Video mẫu có nhân vật 2D viền trắng đứng sau bàn 3D, đổ bóng thật lên sàn gỗ, chuyển động nảy mượt mà theo từng biểu cảm.

---

### Sprint 3: Hệ thống Đa Chủ đề & Đa Bố cục (Ngày 6–8)

**Mục tiêu:** Tách biệt nội dung khỏi hình ảnh; đổi chủ đề hoặc tỉ lệ khung hình chỉ bằng 1 dòng cấu hình trong `.md`.

- **Task 3.1: Thiết kế cấu trúc Asset Pack (`assets/packs/<theme-id>/`)**
  - Tạo chuẩn file `theme.json`:
    ```json
    {
      "id": "science-lab",
      "colors": { "primary": "#FFD166", "accent": "#06D6A0", "captionStroke": "#000000" },
      "lighting": { "ambient": 0.35, "keyColor": "#FFE4B5", "keyIntensity": 1.6 },
      "postprocessing": { "bloomIntensity": 1.2, "dofFocusDistance": 0.02, "vignette": 0.45 }
    }
    ```
  - Chuẩn bị tối thiểu 2 gói bối cảnh `.glb` nhẹ (nén Draco, dưới 3MB/phòng): `science-lab` và `modern-office`.

- **Task 3.2: Xây dựng `<PropItem />` & Trình nạp `.glb`**
  - Dùng `useGLTF` (từ `@react-three/drei`) kèm cấu hình Draco decoder cục bộ (tránh phụ thuộc mạng khi render offline).
  - Hỗ trợ trạng thái động cho đạo cụ: `emissiveIntensity` (phát sáng theo frame), `rotation` (cuộn dây/bánh xe quay), `visible`.

- **Task 3.3: Hoàn thiện 4 Layout chuẩn (`apps/remotion-studio/src/layouts/`)**
  - `diorama-room`: Khung cảnh phòng kín/cắt mặt, FOV 35°.
  - `flyout-world`: Chuyển cảnh không gian mở.
  - `split-compare`: Chia đôi màn hình so sánh 2 đạo cụ/trạng thái.
  - `infographic-stage`: Nền tối giản + biểu đồ/chữ 3D nổi.
  - Tự động áp dụng **Safe Zone**: Đẩy góc nhìn camera lên nhẹ ở chế độ `9:16` để chừa trống 22% phía dưới cho phụ đề.

- **Nghiệm thu Sprint 3:** Cùng 1 file `.md`, render thành công 2 phiên bản: `9:16` (theme `science-lab`) và `16:9` (theme `modern-office`) không bị cắt mất nhân vật hay tràn chữ.

---

### Sprint 4: Phụ đề từng từ, Âm thanh & Lip-sync Tiếng Việt (Ngày 9–11)

**Mục tiêu:** Đồng bộ âm thanh, phụ đề pop-in từng từ và khẩu hình miệng chính xác cho tiếng Việt.

- **Task 4.1: Pipeline Forced Alignment (`packages/audio-pipeline/`)**
  - Sau khi `tts-vieneu` xuất file `.wav`, chạy **WhisperX** (mô hình tiếng Việt) để trích xuất mảng `{ word, startMs, endMs }`.
  - Lưu trực tiếp mảng này vào `timeline.json`.

- **Task 4.2: Component `<WordCaptions />` (`apps/remotion-studio/src/overlays/WordCaptions.tsx`)**
  - Dùng `@remotion/captions` nhóm từ theo cụm 2–4 từ (tránh tràn chiều ngang 9:16).
  - Hiệu ứng pop-in bằng `spring()`, font `Be Vietnam Pro` ExtraBold, viền đen dày (`-webkit-text-stroke` + `text-shadow`), tô màu nổi bật từ đang đọc.

- **Task 4.3: Lip-sync Tiếng Việt (Viseme Mapper)**
  - Viết hàm ánh xạ âm tiết tiếng Việt sang 6 khẩu hình cơ bản:
    - `A` (a, ă, â) | `O` (o, ô, ơ) | `E` (e, ê, i, y) | `U` (u, ư) | `M` (m, b, p) | `REST` (im lặng).
  - Truyền `currentViseme` theo `frame` vào `<CharacterActor />` để đổi lớp miệng.

- **Task 4.4: Mix âm thanh & Ducking trên Remotion**
  - Render giọng đọc, SFX và nhạc nền bằng `<Audio>` của Remotion.
  - Tính hàm `volume={(f) => ...}` tự động hạ nhạc nền xuống `0.15` khi có thoại và tăng lên `0.45` ở khoảng lặng.

- **Nghiệm thu Sprint 4:** Phụ đề khớp giọng đọc dưới 60ms, miệng nhân vật đổi hình tự nhiên theo tiếng Việt, nhạc nền tự nhỏ xuống khi nhân vật nói.

---

### Sprint 5: Hậu kỳ Điện ảnh & VFX 3D (Ngày 12–14)

**Mục tiêu:** Đạt độ bóng bẩy ánh sáng ấm, tia điện phát sáng và hiệu ứng mô hình thu nhỏ.

- **Task 5.1: Tích hợp `@react-three/postprocessing`**
  - Cấu hình `<EffectComposer multisampling={4}>`:
    - `<Bloom mipmapBlur luminanceThreshold={1.0} intensity={theme.bloomIntensity} />` (Selective Bloom: chỉ phát sáng các vật thể có `emissiveIntensity > 1.0` và `toneMapped={false}`).
    - `<DepthOfField>` (bật theo cấu hình camera `dof: true`).
    - `<Vignette>` và `<ToneMapping mode={ToneMappingMode.ACES_FILMIC} />`.

- **Task 5.2: Thư viện `<VfxLayer />` (`apps/remotion-studio/src/stage/VfxLayer.tsx`)**
  - **Quy tắc bắt buộc:** Mọi yếu tố ngẫu nhiên phải dùng `random(seed + frame)` của Remotion.
  - `electric-spark`: Vẽ các đoạn `Line` 3D gấp khúc nối giữa 2 điểm, đổi hình mỗi 2 frame, màu phát sáng `[4, 3, 1]` để kích hoạt Selective Bloom.
  - `cable-pulse`: Tạo đường cong `TubeGeometry` dọc dây điện + Shader cuộn UV (`uTime = frame / fps`) tạo luồng sáng/mũi tên chạy dọc dây.
  - `particles`: Hạt tia lửa / khói tính toán quỹ đạo parabol thuần theo `(frame - startFrame)`.

- **Nghiệm thu Sprint 5:** Cảnh tối bật đèn có ánh sáng ấm lan tỏa, tia điện phát sáng rực rỡ nhưng không làm lóa nhân vật hay phụ đề.

---

### Sprint 6: Tối ưu Render, Rive & Kiểm thử tự động (Ngày 15–17)

**Mục tiêu:** Ổn định hóa tốc độ render và chất lượng đầu ra cho sản xuất hàng loạt.

- **Task 6.1: Tối ưu hiệu năng Render**
  - Benchmark thời gian render video 60s (1080x1920, 30fps) với các mức `concurrency` (2, 4, 6) trên máy hiện tại.
  - Bật cache cho file TTS `.wav` và kết quả WhisperX theo mã hash của nội dung câu thoại (tránh chạy lại TTS khi chỉ sửa góc camera).

- **Task 6.2: Hỗ trợ nhân vật Rive (Tùy chọn nâng cao)**
  - Bổ sung chế độ `type: 'rive-2d'` trong `<CharacterActor />`, render canvas Rive sang `THREE.CanvasTexture` đồng bộ theo `frame`.

- **Task 6.3: Hoàn thiện `packages/critic`**
  - Viết script dùng `renderStill()` của Remotion chụp ảnh đại diện tại các mốc giữa mỗi cảnh -> ghép thành 1 ảnh **Contact Sheet** (`contact-sheet.png`).
  - Kiểm tra tự động: không có lỗi WebGL context lost, phụ đề nằm trong Safe Zone, thời lượng audio khớp timeline.

---

## 4. Rủi ro cần kiểm soát trong quá trình code

| Rủi ro | Dấu hiệu nhận biết | Cách xử lý ngay |
| :--- | :--- | :--- |
| **WebGL Context Lost khi render đa luồng** | Render giữa chừng bị màn hình đen hoặc crash Chromium. | Giảm `concurrency` trong `renderMedia()` xuống `2` hoặc `3`; đảm bảo dispose geometry/texture khi unmount scene. |
| **Lệch hình khi render song song** | Tia sét hoặc hạt bị nhấp nháy bất thường giữa các frame. | Rà soát toàn bộ codebase, thay thế 100% `Math.random()`, `Date.now()`, `useFrame((state, delta) => ...)` bằng công thức tính trực tiếp từ `useCurrentFrame()`. |
| **Trễ nạp file `.glb` trên frame đầu** | Frame 0–5 bị mất bối cảnh 3D. | Dùng `delayRender()` và `continueRender()` của Remotion (hoặc `<Suspense>` tích hợp sẵn của `@remotion/three`) để đợi load xong `.glb` và texture mới chụp frame. |

---

## 5. Thứ tự bắt đầu ngay hôm nay

1. Chạy **Sprint 1 (Task 1.1 & 1.2)** để dựng khung `apps/remotion-studio` và chốt `schemas.ts`.
2. Dựng 1 cảnh test duy nhất (phòng gỗ + 1 nhân vật sticker) ở **Sprint 2** để kiểm tra tốc độ render GPU trên máy của bạn trước khi mở rộng sang đa chủ đề.
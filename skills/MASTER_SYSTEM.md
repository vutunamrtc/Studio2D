# MASTER VIDEO PRODUCTION SKILL SYSTEM
## Tài liệu tổng thể cho phần mềm tự động sản xuất video bằng AI

**Phiên bản:** 1.0  
**Mục đích:** Làm tài liệu nền để AI Agent khảo sát, thiết kế, triển khai và kiểm thử phần mềm tự dựng video đa phong cách.

---

# 1. Tầm nhìn sản phẩm

Xây dựng phần mềm nhận đầu vào là ý tưởng, nội dung hoặc kịch bản, sau đó tự động lập kế hoạch sản xuất, chuẩn bị tài nguyên, dựng cảnh, tạo chuyển động, xử lý âm thanh, phụ đề, render và kiểm tra video đầu ra.

Phần mềm không bị khóa vào một phong cách hình ảnh hoặc một công nghệ render duy nhất.

## 1.1. Phạm vi video

- Hoạt hình 2D, 3D và 2D-3D hybrid.
- Pixel Art, Stickman, Cartoon, Toon.
- Video kể chuyện, truyện ngắn, phim hoạt hình.
- Video giải thích kiến thức (Explainer).
- TikTok, YouTube Shorts và video ngang.
- Motion graphics và ảnh tĩnh kết hợp chuyển động.
- Video dùng nhân vật ảo hoặc tài nguyên AI tạo.
- Video quảng cáo, giới thiệu sản phẩm.
- Video kết hợp nhiều phong cách.

## 1.2. Mục tiêu

1. Chuyển nội dung thành kế hoạch sản xuất video.
2. Duy trì nhất quán nhân vật, bối cảnh, đạo cụ và phong cách.
3. Tạo chuyển động có mục đích cho nhân vật và vật thể.
4. Điều khiển camera, nhịp dựng và chuyển cảnh.
5. Đồng bộ hình ảnh, lời thoại, TTS, nhạc và hiệu ứng.
6. Quản lý timeline thống nhất.
7. Tái sử dụng tài nguyên giữa các cảnh và dự án.
8. Render nhiều định dạng và tỷ lệ khung hình.
9. Tự động kiểm tra chất lượng và cho phép sửa từng phần.
10. Hạn chế gọi AI cho công việc engine có thể thực hiện xác định.

---

# 2. Nguyên tắc kiến trúc

## 2.1. Tách biệt tư duy và thực thi

Không để AI trực tiếp thực hiện mọi thao tác dựng video.

- **AI Director / AI Agents:** Phân tích, lập kế hoạch, lựa chọn cách thể hiện, tạo mô tả cảnh, xác định chuyển động và đánh giá kết quả.
- **Video Engines:** Thực thi chỉ thị đã chuẩn hóa: bố trí cảnh, animation, camera, timeline, audio, compositing và render.
- **Application:** Quản lý dự án, tài nguyên, cấu hình, tiến trình, phiên bản, chỉnh sửa và xuất bản.

Không gọi AI cho các thao tác xác định được bằng dữ liệu hoặc thuật toán như di chuyển đối tượng theo keyframe, ghép clip, đổi kích thước, trộn âm thanh hoặc render.

## 2.2. Style Independent

Logic sản xuất chung không phụ thuộc một phong cách cụ thể. Hệ thống phải hỗ trợ các profile:

- 2D, 3D, Pixel Art, Stickman.
- Motion Graphics.
- Image-based animation.
- Hybrid nhiều phong cách.

Mỗi phong cách được triển khai qua profile, asset schema, renderer và quy tắc chuyên biệt.

## 2.3. Timeline Driven

Mọi nội dung phải có vị trí và thời lượng rõ ràng trên timeline.

- Dùng timebase thống nhất, ưu tiên frame/tick nguyên.
- Scene, shot, animation, audio, caption và effect đều có start/end.
- Có quy tắc xử lý khoảng trống, overlap, transition và crossfade.
- Đồng bộ lời thoại với hình ảnh bằng timestamp.

## 2.4. Asset Reuse

Nhân vật, bối cảnh, đạo cụ, âm thanh, chuyển động mẫu và template có ID ổn định để tái sử dụng.

## 2.5. Modular Engine

Có thể thay thế engine 2D, 3D, audio hoặc render mà không viết lại toàn bộ AI workflow.

## 2.6. Quality Gate

Mỗi giai đoạn có điều kiện kiểm tra. Không chuyển bước khi dữ liệu đầu vào chưa hợp lệ hoặc còn lỗi nghiêm trọng.

## 2.7. Human-in-the-loop

Người dùng có thể duyệt/sửa kịch bản, storyboard, nhân vật, asset, cảnh, timeline, âm thanh; render lại một scene/đoạn hoặc yêu cầu AI đề xuất phương án khác.

---

# 3. Kiến trúc tổng thể

## 3.1. Application Layer

- Quản lý người dùng và dự án.
- Giao diện tạo và chỉnh sửa video.
- Quản lý thư viện asset, template và style profile.
- Cấu hình AI provider, TTS và engine.
- Theo dõi job, render progress và lỗi.
- Quản lý phiên bản, autosave, undo/redo.
- Import/export project.

## 3.2. AI Director Layer

Điều phối các Skill/Agent:

- Master Video Director.
- Production Planner.
- Story & Script.
- Visual Direction.
- Storyboard.
- Scene Composition.
- Character & Asset Planning.
- Animation & Motion Planning.
- Camera Direction.
- Editing & Pacing.
- Audio Production Planning.
- Caption & Text Planning.
- Quality Review.
- Continuity Manager.

Agent phải tạo dữ liệu có cấu trúc theo schema, không chỉ trả về văn bản tự do.

## 3.3. Video Engine Layer

- Project/Scene Engine.
- 2D Renderer.
- 3D Renderer.
- Pixel Art Renderer.
- Image/Motion Graphics Engine.
- Character/Rig Engine.
- Animation Engine.
- Camera Engine.
- Timeline Engine.
- Compositing/Effects Engine.
- Audio Engine.
- Caption Engine.
- Render/Export Engine.

## 3.4. Data & Asset Layer

Quản lý project metadata, script, storyboard, scene/shot, character, asset, animation presets, audio/caption tracks, render profiles, quality reports và version history.

### Sơ đồ luồng tổng quát

```mermaid
flowchart TD
    A[User Input: Idea / Script / Reference] --> B[Project Setup]
    B --> C[Master Video Director]
    C --> D[Story & Script]
    D --> E[Visual Direction]
    E --> F[Storyboard & Shot Planning]
    F --> G[Asset and Character Planning]
    G --> H[Scene Composition]
    H --> I[Animation and Camera Planning]
    I --> J[Timeline Assembly]
    J --> K[Audio and Caption Planning]
    K --> L[Video Engines]
    L --> M[Render]
    M --> N[Automated Quality Control]
    N -->|Pass| O[Final Video]
    N -->|Fix Required| P[Revision Planner]
    P --> L
    O --> Q[Export / Publish]
```

---

# 4. Hệ thống Skill / Agent

Mỗi Skill phải có trách nhiệm riêng, đầu vào, đầu ra, quy trình, tiêu chí hoàn thành và giới hạn rõ ràng.

## 4.1. Core Skills

### A. Master Video Director

**Vai trò:** Điều phối toàn bộ quy trình sản xuất.

**Nhiệm vụ:**
- Hiểu yêu cầu và mục tiêu video.
- Chọn workflow phù hợp.
- Chọn Skill cần kích hoạt.
- Phân công thứ tự xử lý.
- Kiểm tra dependency và dữ liệu đầu ra.
- Quản lý các lần duyệt.
- Tổng hợp trạng thái dự án.
- Yêu cầu sửa đúng công đoạn khi có lỗi.

**Không làm:** Tính toán từng keyframe hoặc trực tiếp render frame.

**Đầu ra:** `production_plan.json`, `workflow_state.json`.

### B. Production Planner

- Ước tính số scene, shot và thời lượng.
- Xác định asset cần có.
- Ước tính chi phí và thời gian xử lý.
- Xác định tác vụ có thể chạy song song.
- Xác định checkpoint cần người dùng duyệt.
- Lập kế hoạch render và kiểm thử.

**Đầu ra:** `production_plan.json`.

### C. Workflow Orchestrator

- Chạy các bước theo dependency.
- Gọi AI hoặc engine đúng thời điểm.
- Quản lý retry, timeout và lỗi.
- Lưu trạng thái từng job.
- Không chạy lại công đoạn không bị ảnh hưởng.
- Hỗ trợ resume sau khi ứng dụng bị dừng.

**Đầu ra:** `workflow_state.json`, job logs.

### D. Continuity Manager

- Theo dõi diện mạo, trang phục và trạng thái nhân vật.
- Theo dõi vị trí, hướng nhìn và trạng thái đạo cụ.
- Theo dõi môi trường và điều kiện ánh sáng.
- Kiểm tra logic thời gian, không gian và hành động giữa các shot.
- Phát hiện thay đổi không được kịch bản giải thích.

**Đầu ra:** `continuity_report.json`.

## 4.2. Pre-production Skills

### 01. Story & Script

- Phân tích chủ đề, đối tượng và thông điệp.
- Tạo cấu trúc mở đầu, phát triển, cao trào và kết thúc.
- Viết lời dẫn và hội thoại.
- Gán cảm xúc, nhịp kể và ý đồ từng đoạn.
- Ước lượng thời lượng lời nói.
- Điều chỉnh nội dung theo video dọc/ngang.
- Phát hiện nội dung thiếu logic hoặc lặp.

**Đầu ra:** `script.json`.

### 02. Visual Direction

- Chọn visual style.
- Xây dựng bảng màu, ánh sáng và chất liệu.
- Quy định tỷ lệ và thiết kế nhân vật.
- Quy định ngôn ngữ hình ảnh.
- Định nghĩa style consistency.
- Tạo style profile dùng chung cho dự án.

**Đầu ra:** `visual_direction.json`.

### 03. Storyboard & Shot Planning

- Chia script thành scene và shot.
- Mô tả hành động và nội dung mỗi shot.
- Chọn shot type và camera intent.
- Gán nhân vật, asset, thoại và âm thanh.
- Ước lượng thời lượng.
- Xác định transition và quan hệ giữa shot.

**Đầu ra:** `storyboard.json`.

## 4.3. Visual Production Skills

### 04. Scene Composition

- Bố trí nhân vật và vật thể.
- Xác định foreground, midground, background.
- Kiểm soát tỷ lệ, khoảng cách và điểm nhìn.
- Tạo chiều sâu.
- Đảm bảo nội dung quan trọng không bị che.
- Tối ưu cho aspect ratio mục tiêu.

**Đầu ra:** `scene_layout.json`.

### 05. Character & Asset

- Tạo hoặc lựa chọn nhân vật.
- Quản lý character sheet, pose, expression và rig.
- Quản lý bối cảnh, đạo cụ, texture và sprite.
- Tạo asset manifest.
- Kiểm tra asset thiếu hoặc sai phiên bản.
- Tái sử dụng asset.
- Quản lý nguồn gốc và quyền sử dụng asset.

**Đầu ra:** `asset_manifest.json`.

### 06. Animation & Motion

- Lập kế hoạch hành động theo thời gian.
- Tạo keyframe và motion curve.
- Walk/run/jump/sit/stand.
- Cử động đầu, mắt, tay, chân và thân.
- Facial expression.
- Object animation và interaction animation.
- Physics, collision và inertia khi engine hỗ trợ.
- Loop, easing, transition và secondary motion.
- Đồng bộ chuyển động với lời thoại và âm thanh.

**Đầu ra:** `animation_plan.json`.

### 07. Camera Direction

- Chọn wide, medium, close-up và các shot type khác.
- Pan, tilt, zoom, tracking, dolly và orbit.
- Camera follow và camera shake.
- Chọn tiêu điểm.
- Tạo camera transition.
- Dùng chuyển động camera để hỗ trợ nội dung, không lạm dụng.
- Kiểm soát safe area và framing.

**Đầu ra:** `camera_plan.json`.

## 4.4. Post-production Skills

### 08. Video Editing

- Sắp xếp shot.
- Điều chỉnh pacing.
- Cắt, nối và trim.
- Transition.
- Speed adjustment.
- Layer/compositing.
- Overlay và visual effects.
- Đồng bộ lời kể với hình ảnh.
- Tạo opening và ending.
- Kiểm soát tổng thời lượng.

**Đầu ra:** `edit_decision.json`, timeline data.

### 09. Audio Production

- Tích hợp TTS hoặc audio recording.
- Quản lý voice profile.
- Chia lời thoại thành đoạn.
- Xác định pause và emphasis.
- Đồng bộ audio với timeline.
- Background music, ambience và sound effects.
- Ducking nhạc nền dưới lời nói.
- Fade, mix, loudness và clipping checks.

**Đầu ra:** `audio_plan.json`.

### 10. Captions & Text

- Tạo subtitle từ script hoặc transcript.
- Đồng bộ timestamp.
- Chia dòng và kiểm soát độ dài.
- Thiết kế typography.
- Text animation và kinetic typography.
- Tiêu đề, nhãn và callout.
- Kiểm tra chính tả và safe area.

**Đầu ra:** `caption_plan.json`.

### 11. Rendering & Export

- Chọn renderer và export profile.
- Xác định resolution, FPS, codec và bitrate.
- Render theo frame hoặc segment.
- Theo dõi tiến trình.
- Retry segment lỗi và resume render.
- Kiểm tra file đầu ra.
- Export nhiều phiên bản.

**Đầu ra:** video file, `render_report.json`.

## 4.5. Quality Skills

### 12. Quality Control

Kiểm tra:
- Scene và shot có đủ không.
- Có frame đen hoặc frame lỗi không.
- Asset có bị thiếu không.
- Nhân vật có sai nhận diện không.
- Chuyển động có giật hoặc bất thường không.
- Camera có lỗi framing không.
- Âm thanh có clipping hoặc mất tiếng không.
- Lời nói và hình ảnh có đồng bộ không.
- Caption có sai hoặc bị che không.
- Thời lượng và định dạng có đúng không.

**Đầu ra:** `quality_report.json`.

### 13. Visual Continuity Review

- So sánh các shot liền kề.
- Phát hiện thay đổi trang phục, màu sắc và hình dáng.
- Kiểm tra vị trí và hướng chuyển động.
- Kiểm tra đạo cụ.
- Kiểm tra ánh sáng và bối cảnh.
- Kiểm tra trạng thái hành động.

**Đầu ra:** `visual_continuity_report.json`.

### 14. Audio Quality Review

- Kiểm tra loudness.
- Kiểm tra clipping.
- Kiểm tra silence ngoài ý muốn.
- Kiểm tra voice/music balance.
- Kiểm tra audio sync.
- Kiểm tra chất lượng TTS và phát âm.

**Đầu ra:** `audio_quality_report.json`.

---

# 5. Skill chuyên biệt theo phong cách

Không đưa logic đặc thù của một phong cách vào Master Skill. Mỗi phong cách có profile và module riêng.

## 5.1. 2D Animation Profile

- Sprite và sprite sheet.
- Skeletal animation.
- 2D rig và bone hierarchy.
- Frame-by-frame animation.
- Parallax.
- 2D camera.
- Layer compositing.

## 5.2. 3D Animation Profile

- Mesh, material và texture.
- Rigging và skeleton.
- IK/FK.
- 3D lighting và camera.
- Animation clips.
- Physics và collision.
- Toon/cel shading khi cần.

## 5.3. Pixel Art Profile

- Pixel grid và pixel density.
- Palette giới hạn.
- Sprite sheet.
- Frame consistency.
- Pixel-perfect camera.
- Không làm nhòe pixel khi scale.
- Animation theo frame.

## 5.4. Stickman Profile

- Rig đơn giản.
- Pose library.
- Limb articulation.
- Gesture và body language.
- Exaggerated motion.
- Interaction với vật thể.
- Silhouette clarity.

## 5.5. Motion Graphics Profile

- Shape animation.
- Typography animation.
- Transform và masking.
- Infographic.
- Chart animation.
- Layer transition.
- Procedural motion.

## 5.6. Image-based Video Profile

- Ảnh tĩnh và image sequence.
- Pan/zoom.
- Parallax depth.
- 2.5D camera.
- Mask và compositing.
- AI-generated image consistency.

---

# 6. Chuẩn dữ liệu giao tiếp giữa các Skill

Tất cả Skill trao đổi thông tin qua schema có phiên bản. Không để mỗi Agent tự đặt tên trường dữ liệu tùy ý.

## 6.1. Project Configuration

```json
{
  "project_id": "project_001",
  "name": "My Video",
  "style": "2d_cartoon",
  "format": "vertical",
  "width": 1080,
  "height": 1920,
  "fps": 30,
  "target_duration_seconds": 60,
  "language": "vi",
  "schema_version": "1.0"
}
```

## 6.2. Script Schema

```json
{
  "script_id": "script_001",
  "title": "Example Story",
  "language": "vi",
  "segments": [
    {
      "segment_id": "seg_001",
      "narration": "Nội dung lời kể...",
      "dialogues": [],
      "emotion": "curious",
      "estimated_duration_seconds": 8
    }
  ]
}
```

## 6.3. Storyboard Schema

```json
{
  "storyboard_id": "storyboard_001",
  "scenes": [
    {
      "scene_id": "scene_001",
      "description": "Nhân vật bước vào phòng",
      "duration_frames": 240,
      "shots": [
        {
          "shot_id": "shot_001",
          "shot_type": "medium",
          "action": "character_walks_in",
          "characters": ["character_001"],
          "assets": ["room_001"],
          "camera": "camera_001"
        }
      ]
    }
  ]
}
```

## 6.4. Animation Schema

```json
{
  "animation_id": "anim_001",
  "target_id": "character_001",
  "start_frame": 0,
  "end_frame": 90,
  "actions": [
    {
      "type": "position",
      "from": [0, 0],
      "to": [200, 0],
      "easing": "ease_in_out"
    }
  ]
}
```

## 6.5. Timeline Schema

```json
{
  "timeline_id": "timeline_001",
  "fps": 30,
  "tracks": [
    {
      "track_id": "video_001",
      "type": "video",
      "clips": [
        {
          "clip_id": "clip_001",
          "source_id": "scene_001",
          "start_frame": 0,
          "duration_frames": 240
        }
      ]
    },
    {
      "track_id": "audio_001",
      "type": "audio",
      "clips": []
    },
    {
      "track_id": "caption_001",
      "type": "caption",
      "clips": []
    }
  ]
}
```

Đây là schema minh họa ban đầu. Khi triển khai phải tạo JSON Schema chính thức, validate đầu vào/đầu ra, hỗ trợ migration và không tự ý thay đổi schema giữa các Agent.

---

# 7. Quy trình tự động sản xuất video

## Giai đoạn 1: Nhận yêu cầu

Người dùng nhập:
- Ý tưởng hoặc kịch bản.
- Loại video và phong cách.
- Tỷ lệ khung hình.
- Thời lượng mục tiêu.
- Ngôn ngữ và giọng đọc.
- Tài nguyên tham chiếu nếu có.

## Giai đoạn 2: Tiền sản xuất

1. Master Director phân tích yêu cầu.
2. Story Agent tạo hoặc chuẩn hóa kịch bản.
3. Visual Director chọn style profile.
4. Storyboard Agent chia scene/shot.
5. Production Planner lập kế hoạch asset và thời gian.
6. Continuity Manager thiết lập trạng thái ban đầu.

**Quality Gate:** Người dùng duyệt script và storyboard nếu chế độ duyệt được bật.

## Giai đoạn 3: Chuẩn bị tài nguyên

1. Kiểm tra thư viện asset.
2. Tái sử dụng asset phù hợp.
3. Tạo asset còn thiếu.
4. Tạo nhân vật, biểu cảm và pose.
5. Chuẩn bị bối cảnh, đạo cụ và âm thanh.
6. Kiểm tra asset manifest.

**Quality Gate:** Không dựng scene nếu asset bắt buộc chưa sẵn sàng.

## Giai đoạn 4: Dựng cảnh và chuyển động

1. Tạo scene layout.
2. Đặt nhân vật và vật thể.
3. Áp dụng animation plan.
4. Áp dụng camera plan.
5. Tạo hiệu ứng và chuyển cảnh.
6. Kiểm tra continuity.
7. Preview từng scene.

**Quality Gate:** Scene phải đạt tiêu chí hình ảnh và chuyển động.

## Giai đoạn 5: Hậu kỳ

1. Tạo TTS hoặc nhập audio.
2. Đồng bộ lời nói với timeline.
3. Tạo nhạc nền và hiệu ứng.
4. Tạo caption.
5. Lắp ráp timeline.
6. Điều chỉnh pacing và transitions.

**Quality Gate:** Kiểm tra audio, caption và thời lượng.

## Giai đoạn 6: Render

1. Validate timeline.
2. Chọn render profile.
3. Render preview.
4. Kiểm tra preview.
5. Render final.
6. Kiểm tra file đầu ra.

## Giai đoạn 7: Quality Control

1. Kiểm tra hình ảnh.
2. Kiểm tra chuyển động.
3. Kiểm tra continuity.
4. Kiểm tra âm thanh.
5. Kiểm tra caption.
6. Tạo quality report.
7. Nếu lỗi, tạo revision task đúng module liên quan.
8. Render lại phần bị ảnh hưởng.

## Giai đoạn 8: Hoàn thành

- Lưu project, asset manifest và timeline.
- Lưu render profile và báo cáo chất lượng.
- Xuất video.
- Đánh dấu phiên bản hoàn thành.

---

# 8. Nguyên tắc Animation và Visual Storytelling

Các quy tắc chung được điều chỉnh theo khả năng của từng engine.

## 8.1. Chuyển động phải có mục đích

Mọi chuyển động nên phục vụ ít nhất một mục đích:
- Diễn tả hành động.
- Thể hiện cảm xúc.
- Làm rõ nội dung lời kể.
- Hướng sự chú ý.
- Tạo nhịp điệu.
- Tạo cảm giác không gian.

Không thêm chuyển động ngẫu nhiên chỉ để cảnh trông bận rộn.

## 8.2. Không để cảnh thiếu sức sống

Khi nội dung yêu cầu hoạt động, không để nhân vật và vật thể đứng bất động một cách không hợp lý.

Có thể dùng:
- Body movement.
- Eye movement.
- Breathing.
- Secondary motion.
- Environmental motion.
- Object interaction.
- Camera movement.

Không bắt buộc mọi đối tượng chuyển động liên tục. Chuyển động phải tự nhiên và có chọn lọc.

## 8.3. Đa dạng góc quay

Kết hợp khi phù hợp:
- Establishing shot.
- Wide shot.
- Medium shot.
- Close-up.
- Insert shot.
- Reaction shot.
- Over-the-shoulder.
- Point-of-view.

Không lặp một loại shot quá lâu nếu nội dung cần thay đổi góc nhìn.

## 8.4. Camera phục vụ câu chuyện

- Wide shot giới thiệu không gian.
- Close-up nhấn mạnh cảm xúc hoặc chi tiết.
- Tracking theo hành động.
- Pan khám phá không gian.
- Zoom có chủ đích.
- Không lạm dụng camera shake hoặc chuyển cảnh phức tạp.

## 8.5. Continuity

- Không đổi trang phục không có lý do.
- Không tự ý thay đổi màu sắc hoặc tỷ lệ nhân vật.
- Không để đạo cụ biến mất hoặc xuất hiện tùy tiện.
- Duy trì hướng nhìn và trục chuyển động hợp lý.
- Duy trì logic thời gian và vị trí.
- Mọi thay đổi trạng thái phải có nguyên nhân trong câu chuyện.

## 8.6. Opening và Ending

Với video theo tập hoặc format yêu cầu:
- Có opening/title card riêng.
- Có ending/title card riêng.
- Tiêu đề dễ đọc.
- Animation có chủ đích.
- Thời lượng title card tính vào tổng thời lượng.
- Không tự động thêm logo/branding ngoài yêu cầu.

---

# 9. Audio và TTS Standards

## 9.1. Voice

- Có voice profile rõ ràng và nhất quán.
- Tốc độ đọc phù hợp.
- Có pause theo dấu câu và ngữ nghĩa.
- Không nối các câu thành chuỗi đọc liên tục.
- Điều chỉnh cảm xúc nếu TTS hỗ trợ.

## 9.2. Background Music

- Nhạc nền không lấn át lời nói.
- Tự động ducking khi có lời thoại.
- Chọn nhạc phù hợp cảm xúc.
- Có fade in/out.
- Không thay đổi nhạc đột ngột nếu không có chủ đích.

## 9.3. Sound Effects

- Chỉ dùng hiệu ứng khi hỗ trợ hành động hoặc bối cảnh.
- Đồng bộ với sự kiện trên hình.
- Kiểm soát âm lượng.
- Tránh lặp hiệu ứng gây khó chịu.

## 9.4. Audio Quality

- Không clipping.
- Không mất tiếng bất thường.
- Không lệch sync.
- Không có khoảng im lặng ngoài ý muốn.
- Không để nhiều lớp âm thanh xung đột.

---

# 10. Video Format và Export Standards

Hệ thống hỗ trợ cấu hình thay vì cố định một định dạng.

| Preset | Tỷ lệ | Kích thước tham khảo |
|---|---:|---:|
| Vertical Full HD | 9:16 | 1080 × 1920 |
| Horizontal Full HD | 16:9 | 1920 × 1080 |
| Square | 1:1 | 1080 × 1080 |
| Vertical HD | 9:16 | 720 × 1280 |

Các tham số cấu hình:
- FPS: 24, 25, 30, 50, 60.
- Codec: H.264, H.265 khi hỗ trợ.
- Container: MP4.
- Bitrate.
- Audio codec và sample rate.
- Resolution.
- Pixel aspect ratio nếu cần.

Không mặc định mọi nền tảng có cùng giới hạn hoặc yêu cầu. Dùng export profile có thể cập nhật.

---

# 11. Quản lý tài nguyên và cấu trúc dự án

Cấu trúc tham khảo:

```text
workspace/
├── projects/
│   └── project_001/
│       ├── project.json
│       ├── config/
│       │   ├── visual_direction.json
│       │   └── render_profile.json
│       ├── script/
│       │   └── script.json
│       ├── storyboard/
│       │   └── storyboard.json
│       ├── scenes/
│       │   ├── scene_001.json
│       │   └── scene_002.json
│       ├── timeline/
│       │   └── timeline.json
│       ├── assets/
│       │   ├── characters/
│       │   ├── backgrounds/
│       │   ├── props/
│       │   ├── sprites/
│       │   ├── images/
│       │   └── audio/
│       ├── captions/
│       ├── previews/
│       ├── renders/
│       ├── reports/
│       └── versions/
├── shared-assets/
├── style-profiles/
├── animation-presets/
├── templates/
└── skills/
```

Yêu cầu:
- Asset có ID ổn định, metadata, version và source.
- Có trạng thái ready/missing/failed.
- Có thể dùng chung giữa dự án.
- Không ghi đè asset gốc khi chỉnh sửa.
- Có cơ chế cache và cleanup.

---

# 12. Giao diện phần mềm đề xuất

1. **Dashboard:** Danh sách dự án, trạng thái render và tác vụ.
2. **Project Setup:** Chọn loại video, style, tỷ lệ và thời lượng.
3. **AI Director:** Nhập ý tưởng, tạo và duyệt kịch bản.
4. **Storyboard Editor:** Xem và chỉnh sửa scene/shot.
5. **Character Studio:** Tạo và quản lý nhân vật.
6. **Asset Library:** Quản lý hình ảnh, âm thanh và tài nguyên.
7. **Scene Editor:** Bố trí cảnh và vật thể.
8. **Animation Editor:** Điều chỉnh chuyển động.
9. **Camera Editor:** Điều chỉnh góc quay và camera path.
10. **Timeline Editor:** Ghép cảnh, audio, caption và effects.
11. **Preview Player:** Xem trước video.
12. **Render Manager:** Theo dõi render và export.
13. **Quality Report:** Xem lỗi và yêu cầu sửa.
14. **Settings:** AI provider, TTS, engine, storage và presets.

Không cần triển khai tất cả UI cùng lúc. Có thể bắt đầu bằng workflow tự động và editor cơ bản, sau đó mở rộng.

---

# 13. Tiết kiệm AI Token và tối ưu hiệu năng

1. Không gọi AI cho mỗi frame.
2. Không yêu cầu AI mô tả lại asset đã có.
3. Lưu và tái sử dụng kết quả đã duyệt.
4. Chỉ gửi context liên quan đến scene hiện tại.
5. Dùng schema JSON để hạn chế phản hồi dài.
6. Cache các kết quả không thay đổi.
7. Dùng engine thực hiện animation và compositing.
8. Chỉ gọi AI khi có nội dung mới hoặc cần quyết định.
9. Chỉ render lại scene/segment bị thay đổi.
10. Dùng model nhỏ cho tác vụ đơn giản và model mạnh cho quyết định phức tạp.
11. Có chế độ manual để giảm việc gọi AI.
12. Theo dõi token, chi phí, thời gian và số lần retry.

---

# 14. Error Handling và Revision Workflow

Mỗi công đoạn cần input validation, output validation, timeout, retry policy, error code, logging và checkpoint.

Ví dụ:

```json
{
  "job_id": "job_001",
  "module": "animation_engine",
  "status": "failed",
  "error_code": "ASSET_NOT_FOUND",
  "message": "Missing character sprite",
  "retryable": false,
  "affected_scene_ids": ["scene_002"]
}
```

Quy tắc sửa:
- Lỗi script: quay lại Story Skill.
- Lỗi storyboard: quay lại Storyboard Skill.
- Lỗi asset: quay lại Asset Manager.
- Lỗi chuyển động: sửa Animation Plan hoặc Engine.
- Lỗi camera: sửa Camera Plan.
- Lỗi audio: sửa Audio Pipeline.
- Lỗi render: kiểm tra Render Engine và retry segment.
- Lỗi continuity: xác định scene liên quan và cập nhật trạng thái.

Không tạo lại toàn bộ video khi chỉ một scene bị lỗi.

---

# 15. Quality Gate và tiêu chí nghiệm thu

| Giai đoạn | Điều kiện đạt |
|---|---|
| Script | Đúng chủ đề, logic, đủ nội dung |
| Visual Direction | Có style profile rõ ràng |
| Storyboard | Scene/shot có mô tả và thời lượng |
| Asset | Asset bắt buộc đầy đủ |
| Scene | Bố cục hợp lệ |
| Animation | Chuyển động đúng hành động |
| Camera | Khung hình và chuyển động hợp lý |
| Audio | Đúng lời, đúng sync, âm lượng cân bằng |
| Captions | Đúng nội dung và timestamp |
| Render | File hợp lệ, đúng cấu hình |
| QC | Không còn lỗi nghiêm trọng |

Phân loại lỗi:
- **Critical:** Không thể xuất bản.
- **Major:** Ảnh hưởng đáng kể đến nội dung hoặc trải nghiệm.
- **Minor:** Lỗi nhỏ, có thể chấp nhận hoặc sửa sau.
- **Suggestion:** Đề xuất cải thiện.

Chỉ đánh dấu hoàn thành khi không còn lỗi Critical và lỗi Major đã được xử lý hoặc người dùng chấp thuận ngoại lệ.

---

# 16. Lộ trình triển khai

## Phase 1 – Core Foundation

- Project management.
- Project schema.
- Skill orchestration.
- JSON validation.
- Asset management cơ bản.
- Workflow state và logging.

**Kết quả:** Tạo được project và chuyển nội dung thành production plan.

## Phase 2 – Pre-production

- Story & Script.
- Visual Direction.
- Storyboard.
- Production Planner.
- Continuity data.

**Kết quả:** Tạo được kịch bản và storyboard có cấu trúc.

## Phase 3 – Basic Video Engine

- Scene Engine.
- 2D Renderer.
- Character/Asset Engine.
- Animation Engine cơ bản.
- Camera Engine.
- Timeline Engine.

**Kết quả:** Dựng được video 2D cơ bản từ storyboard.

## Phase 4 – Audio & Post-production

- TTS integration.
- Audio mixing.
- Captions.
- Transitions.
- Video editing pipeline.

**Kết quả:** Video có lời đọc, nhạc, hiệu ứng và phụ đề.

## Phase 5 – Rendering & QC

- Render queue.
- Segment rendering.
- Resume/retry.
- Export profiles.
- Automated QC.
- Revision workflow.

**Kết quả:** Tự động render và kiểm tra video hoàn chỉnh.

## Phase 6 – Multi-style Expansion

- Pixel Art.
- Stickman.
- Motion Graphics.
- Image-based animation.
- 3D/Toon.
- Hybrid rendering.

**Kết quả:** Một workflow chung có thể sản xuất nhiều phong cách.

## Phase 7 – Advanced Editing

- Timeline editor đầy đủ.
- Keyframe editor.
- Camera path editor.
- Asset library nâng cao.
- Template và batch production.

**Kết quả:** Phần mềm vừa tự động dựng vừa cho phép người dùng kiểm soát sâu.

---

# 17. Quy tắc dành cho AI Agent triển khai

AI Agent phải:

1. Đọc toàn bộ tài liệu trước khi thiết kế hoặc sửa kiến trúc.
2. Khảo sát repository hiện tại trước khi thay đổi.
3. Không tự ý thay thế công nghệ đang hoạt động tốt.
4. Không xây dựng lại chức năng đã tồn tại.
5. Lập danh sách module hiện có, thiếu và cần nâng cấp.
6. Chia triển khai thành task nhỏ có thể kiểm thử.
7. Ưu tiên MVP chạy được trước khi mở rộng.
8. Mỗi module phải có interface và test.
9. Mọi giao tiếp giữa Skill/Agent phải theo schema.
10. Không hard-code một phong cách video vào core.
11. Không tự quyết định thông số render không được xác thực.
12. Không xóa asset hoặc dữ liệu người dùng khi chưa có cơ chế bảo vệ.
13. Có checkpoint và khả năng khôi phục.
14. Cập nhật tài liệu khi thay đổi kiến trúc.
15. Báo cáo rõ tính năng hoàn thành, chưa hoàn thành và giới hạn thực tế.

## 17.1. Quy trình Agent bắt buộc

```text
1. Repository Audit
2. Existing Architecture Analysis
3. Gap Analysis
4. Proposed Implementation Plan
5. User/Owner Approval if required
6. Incremental Implementation
7. Unit and Integration Tests
8. End-to-End Video Generation Test
9. Quality Review
10. Documentation Update
```

## 17.2. Không được làm

- Không xây dựng toàn bộ hệ thống chỉ bằng prompt.
- Không tạo một Agent khổng lồ xử lý tất cả.
- Không gọi AI liên tục cho từng frame.
- Không phụ thuộc vào một nhà cung cấp AI duy nhất.
- Không buộc tất cả phong cách dùng cùng một animation engine.
- Không render final trước khi timeline được validate.
- Không coi render thành công đồng nghĩa video đã đạt chất lượng.

---

# 18. Definition of Done – Tiêu chuẩn MVP

Một phiên bản phần mềm được coi là đạt MVP khi:

- Người dùng tạo được project.
- Nhập ý tưởng hoặc kịch bản.
- AI tạo được script và storyboard có cấu trúc.
- Hệ thống quản lý được nhân vật và asset.
- Có thể tạo ít nhất một loại video thực tế.
- Có animation và camera cơ bản.
- Có timeline.
- Có audio/TTS và caption.
- Có thể preview và render MP4.
- Có báo cáo kiểm tra đầu ra.
- Có thể sửa và render lại một phần.
- Có thể lưu và mở lại project.

Các phong cách khác được bổ sung qua profile và engine riêng, không cần viết lại workflow cốt lõi.

---

# 19. Nguyên tắc kiến trúc cuối cùng

Mục tiêu không phải tạo một công cụ chỉ biết ghép ảnh thành video. Mục tiêu là xây dựng một **AI Video Production Software** có khả năng:

1. Hiểu câu chuyện.
2. Kể chuyện bằng hình ảnh.
3. Chọn góc quay.
4. Tạo chuyển động nhân vật và vật thể.
5. Kiểm soát nhịp dựng.
6. Phối hợp giọng đọc, nhạc và hiệu ứng.
7. Kiểm tra chất lượng.
8. Sửa đúng phần có vấn đề.
9. Tái sử dụng tài nguyên.
10. Mở rộng sang nhiều phong cách và định dạng.

> **AI là đạo diễn và người lập kế hoạch. Video Engine là đội ngũ thực thi. Timeline là nguồn sự thật về thời gian. Asset Library là nguồn sự thật về tài nguyên. Quality Control là cổng kiểm duyệt trước khi xuất bản.**

Tất cả module phải hoạt động theo kiến trúc thống nhất, có thể thay thế, mở rộng và kiểm thử độc lập.

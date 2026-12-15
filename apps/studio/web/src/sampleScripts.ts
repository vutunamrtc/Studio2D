export interface SampleScriptPreset {
  id: string;
  label: string;
  markdown: string;
}

export const SAMPLE_SCRIPTS: SampleScriptPreset[] = [
  {
    id: 'static-electricity-25d',
    label: 'Tĩnh điện Phòng thí nghiệm (2.5D + Flyout)',
    markdown: `---
title: Ánh sáng trong bóng tối
aspect: 9:16
theme: science-lab
style: bean-cartoon
music: lofi
---

## Cảnh 1: Bàn thí nghiệm trong phòng tối
Bố cục: diorama-room
Bối cảnh: room
Cỡ cảnh: wide
Bàn: có
Đèn: lamp
Đạo cụ: desk-lamp, glow-flask, copper-spool
Camera: push-in
Boong (binh tinh): Trong bóng tối, chỉ cần một chút tĩnh điện là đủ tạo ra tia sáng.

## Cảnh 2: Kích hoạt cuộn dây Tesla
Bố cục: diorama-room
Bối cảnh: room
Cỡ cảnh: medium
Bàn: có
Đạo cụ: tesla-coil, glow-flask, copper-spool
Hiệu ứng: electric-spark, cable-pulse, particles
Camera: shake
Boong (ngac nhien): Nhìn bình thủy tinh phát sáng và tia điện chạy dọc trên bàn này!

## Cảnh 3: So sánh trực quan hai trạng thái
Bố cục: split-compare
Đạo cụ: copper-spool, tesla-coil
Hiệu ứng: electric-spark
Camera: push-in
Boong (suy nghi): Một bên là cuộn dây đồng thường, bên kia là mạch cộng hưởng phát sáng rực rỡ.

## Cảnh 4: Bay lên toàn cảnh khu phố
Bố cục: flyout-world
Đạo cụ: tesla-coil, glow-flask
Hiệu ứng: cable-pulse
Camera: flyout
Boong (vui): Và thế là một sợi dây nhỏ bé có thể thắp sáng cả một góc phố!
`,
  },
  {
    id: 'office-infographic',
    label: 'Văn phòng & Biểu đồ 3D (16:9)',
    markdown: `---
title: Tối ưu năng suất với Studio 2.5D
aspect: 16:9
theme: modern-office
style: bean-cartoon
music: lofi
---

## Cảnh 1: Góc làm việc ban ngày
Bố cục: diorama-room
Bối cảnh: office
Cỡ cảnh: medium
Bàn: có
Đạo cụ: monitor, desk-lamp
Camera: pan-right
Boong (vui): Xin chào! Hôm nay mình sẽ thử dựng hoạt hình 2.5D chỉ từ một file chữ đơn giản.

## Cảnh 2: Số liệu tăng trưởng 3D
Bố cục: infographic-stage
Đạo cụ: battery-pack, chart-tower
Camera: push-in
Boong (ngac nhien): Tốc độ dựng cảnh tăng gấp ba lần mà vẫn giữ được ánh sáng và bóng đổ chân thật.
`,
  },
  {
    id: 'night-workshop-square',
    label: 'Xưởng đêm Cuộn Tesla (1:1)',
    markdown: `---
title: Thí nghiệm xưởng đêm
aspect: 1:1
theme: night-workshop
style: bean-cartoon
music: lofi
---

## Cảnh 1: Đèn bàn hổ phách
Bố cục: diorama-room
Bàn: có
Đạo cụ: desk-lamp, tesla-coil, glow-flask
Hiệu ứng: electric-spark, particles
Camera: push-in
Boong (binh tinh): Khi màn đêm buông xuống, ánh sáng ấm và tia điện nổi bật hơn bao giờ hết.
`,
  },
];

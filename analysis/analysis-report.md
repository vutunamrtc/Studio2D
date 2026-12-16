# Video Reverse Engineering Analysis Report

- **Source Video**: `How_You_Invented_Electricity_4cd85ad4.mp4`
- **Resolution**: 1080×1920 (9:16)
- **Frame Rate**: 30 fps (2086 frames)
- **Duration**: 69.53 s
- **Video Codec**: av1 · **Bitrate**: 845 kbps
- **Audio**: aac 44100Hz 2ch (mean -17.9 dB)

## Adaptive Frame Extraction Summary

- **Extracted Frames**: 28 (skipped 12 near-duplicates)
- **Detected Scene Cuts**: 12 (4.73s, 23.37s, 31.2s, 32.47s, 36.77s, 43.83s, 49.13s, 51.73s, 54.3s, 55.67s, 60.57s, 62.03s)
- **Contact Sheet**: /analysis/contact-sheet.jpg

## Scene Breakdown (Observed vs Inferred)

| Scene | Range | Duration | Observed Brightness | Observed Motion | Inferred Layout | Inferred Camera | Confidence |
|---|---|---|---|---|---|---|---|
| SC01_1 | 0.00s–2.17s | 2.17s | 10% | 3.5% | `diorama-room` | `push-in` | 94% |
| SC01_2 | 2.17s–4.33s | 2.16s | 17% | 7.7% | `diorama-room` | `pull-out` | 94% |
| SC01_3 | 4.33s–6.50s | 2.17s | 8% | 4.4% | `diorama-room` | `push-in` | 94% |
| SC02_1 | 6.50s–9.25s | 2.75s | 27% | 7.3% | `diorama-room` | `shake` | 94% |
| SC02_2 | 9.25s–12.00s | 2.75s | 35% | 4.9% | `diorama-room` | `pan-right` | 94% |
| SC03 | 12.00s–14.50s | 2.50s | 20% | 9.7% | `diorama-room` | `push-in` | 94% |
| SC04_1 | 14.50s–17.25s | 2.75s | 34% | 8.5% | `palace-hall` | `crane-out` | 93% |
| SC04_2 | 17.25s–20.00s | 2.75s | 37% | 10.8% | `palace-hall` | `push-in` | 93% |
| SC05 | 20.00s–22.50s | 2.50s | 28% | 11.3% | `diorama-room` | `shake` | 94% |
| SC06_1 | 22.50s–25.13s | 2.63s | 18% | 3.5% | `diorama-room` | `zoom-to-prop` | 94% |
| SC06_2 | 25.13s–27.75s | 2.62s | 18% | 3.4% | `diorama-room` | `pan-left` | 94% |
| SC06_3 | 27.75s–30.38s | 2.63s | 21% | 5.5% | `diorama-room` | `pan-right` | 94% |
| SC06_4 | 30.38s–33.00s | 2.62s | 36% | 11.1% | `diorama-room` | `pan-left` | 94% |
| SC07_1 | 33.00s–35.38s | 2.38s | 10% | 6.7% | `diorama-room` | `push-in` | 95% |
| SC07_2 | 35.38s–37.75s | 2.37s | 20% | 6.6% | `diorama-room` | `pan-left` | 95% |
| SC07_3 | 37.75s–40.13s | 2.38s | 43% | 5.3% | `diorama-room` | `pan-right` | 95% |
| SC07_4 | 40.13s–42.50s | 2.37s | 26% | 7.2% | `diorama-room` | `pan-left` | 95% |
| SC08_1 | 42.50s–45.50s | 3.00s | 33% | 14.6% | `flyout-world` | `flyout` | 95% |
| SC08_2 | 45.50s–48.50s | 3.00s | 14% | 8.4% | `flyout-world` | `pan-left` | 95% |
| SC09_1 | 48.50s–51.25s | 2.75s | 9% | 6.0% | `power-street` | `pan-right` | 94% |
| SC09_2 | 51.25s–54.00s | 2.75s | 16% | 9.8% | `power-street` | `pan-right` | 94% |
| SC09_3 | 54.00s–56.75s | 2.75s | 16% | 7.2% | `power-street` | `pan-left` | 94% |
| SC09_4 | 56.75s–59.50s | 2.75s | 18% | 1.5% | `power-street` | `pan-right` | 94% |
| SC10_1 | 59.50s–61.50s | 2.00s | 31% | 18.3% | `royal-bedroom` | `push-in` | 92% |
| SC10_2 | 61.50s–63.50s | 2.00s | 28% | 17.0% | `royal-bedroom` | `pan-right` | 92% |
| SC11_1 | 63.50s–65.51s | 2.01s | 20% | 9.6% | `dresser-closeup` | `push-in` | 95% |
| SC11_2 | 65.51s–67.52s | 2.01s | 30% | 13.2% | `dresser-closeup` | `pan-left` | 95% |
| SC11_3 | 67.52s–69.53s | 2.01s | 35% | 4.6% | `dresser-closeup` | `pan-right` | 95% |

## Warnings & Limitations

- No critical analysis warnings.

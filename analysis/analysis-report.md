# Video Reverse Engineering Analysis Report

- **Source Video**: `How_You_Invented_Electricity_4cd85ad4.mp4`
- **Resolution**: 1080×1920 (9:16)
- **Frame Rate**: 30 fps (2086 frames)
- **Duration**: 69.53 s
- **Video Codec**: av1 · **Bitrate**: 845 kbps
- **Audio**: aac 44100Hz 2ch (mean -17.9 dB)

## Adaptive Frame Extraction Summary

- **Extracted Frames**: 28 (skipped 12 near-duplicates)
- **Detected Scene Cuts**: 9 (31.2s, 32.47s, 36.77s, 43.83s, 49.13s, 51.73s, 54.3s, 60.57s, 62.03s)
- **Contact Sheet**: /analysis/contact-sheet.jpg

## Scene Breakdown (Observed vs Inferred)

| Scene | Range | Duration | Observed Brightness | Observed Motion | Inferred Layout | Inferred Camera | Confidence |
|---|---|---|---|---|---|---|---|
| SC01 | 0.00s–6.50s | 6.50s | 12% | 5.1% | `diorama-room` | `push-in` | 94% |
| SC02 | 6.50s–12.00s | 5.50s | 31% | 6.2% | `diorama-room` | `shake` | 94% |
| SC03 | 12.00s–14.50s | 2.50s | 20% | 9.7% | `diorama-room` | `push-in` | 94% |
| SC04 | 14.50s–20.00s | 5.50s | 36% | 9.6% | `palace-hall` | `crane-out` | 93% |
| SC05 | 20.00s–22.50s | 2.50s | 28% | 11.3% | `diorama-room` | `shake` | 94% |
| SC06 | 22.50s–33.00s | 10.50s | 23% | 5.7% | `diorama-room` | `zoom-to-prop` | 94% |
| SC07 | 33.00s–42.50s | 9.50s | 25% | 6.4% | `diorama-room` | `push-in` | 95% |
| SC08 | 42.50s–48.50s | 6.00s | 23% | 11.5% | `flyout-world` | `flyout` | 95% |
| SC09 | 48.50s–59.50s | 11.00s | 14% | 6.2% | `power-street` | `pan-right` | 94% |
| SC10 | 59.50s–63.50s | 4.00s | 29% | 17.7% | `royal-bedroom` | `push-in` | 92% |
| SC11 | 63.50s–69.53s | 6.03s | 27% | 9.5% | `dresser-closeup` | `push-in` | 95% |

## Warnings & Limitations

- No critical analysis warnings.

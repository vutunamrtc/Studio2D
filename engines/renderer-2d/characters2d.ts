/**
 * Bộ dựng nhân vật 2D Vector Rig chất lượng cao (cel-shaded + nét mực đậm).
 * Hỗ trợ: bean-cartoon (mẫu storytime), stickman, chibi.
 */
export const CHARACTER_RENDERER_JS = `
function buildCharacterSvg(charObj, state) {
  const app = charObj.appearance || {};
  const headColor = app.headColor || '#FFFFFF';
  const shirtColor = app.shirtColor || '#8FA3B8';
  const pantsColor = app.pantsColor || '#1E293B';
  const outline = app.outlineColor || '#111827';
  const hat = app.hat || 'none';
  const hatColor = app.hatColor || '#DC2626';

  const mouthOpen = state.mouthOpen || 0;
  const mouthRy = 5 + Math.round(mouthOpen * 18);
  const mouthRx = 11 + Math.round(mouthOpen * 9);
  const isHappy = state.emotion === 'happy' || state.emotion === 'laugh';
  const isAngry = state.emotion === 'angry';
  const isSurprised = state.emotion === 'surprised' || state.emotion === 'sweat';
  const isThinking = state.emotion === 'thinking';
  const bobY = state.isSpeaking ? Math.sin(state.timeMs / 95) * 4 : Math.sin(state.timeMs / 420) * 1.5;
  const armWave = state.isSpeaking ? Math.sin(state.timeMs / 135) * 16 : Math.sin(state.timeMs / 600) * 3;

  // Mũ lưỡi trai ôm trọn đỉnh đầu (không hở chỏm trắng)
  const hatSvg = hat === 'cap'
    ? \`<g>
        <path d="M -56 -140 C -54 -204, 54 -204, 56 -140 Q 0 -132 -56 -140 Z" fill="\${hatColor}" stroke="\${outline}" stroke-width="8" stroke-linejoin="round"/>
        <path d="M -42 -152 C -32 -184, 18 -188, 38 -166" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="6" stroke-linecap="round"/>
        <path d="M -56 -140 Q 12 -130 78 -136 Q 58 -150 22 -144 Z" fill="\${hatColor}" stroke="\${outline}" stroke-width="8" stroke-linejoin="round"/>
       </g>\`
    : hat === 'beanie'
    ? \`<g>
        <path d="M -56 -142 C -52 -200, 52 -200, 56 -142 Z" fill="\${hatColor}" stroke="\${outline}" stroke-width="8"/>
        <rect x="-58" y="-152" width="116" height="22" rx="10" fill="\${hatColor}" stroke="\${outline}" stroke-width="7"/>
       </g>\`
    : hat === 'non-la'
    ? \`<polygon points="0,-212 -86,-136 86,-136" fill="#FDE68A" stroke="\${outline}" stroke-width="7" stroke-linejoin="round"/>\`
    : '';

  const sweatSvg = state.emotion === 'sweat' || state.emotion === 'surprised'
    ? \`<path d="M 42 -152 C 55 -132, 57 -115, 42 -110 C 27 -115, 29 -132, 42 -152 Z" fill="#38BDF8" stroke="\${outline}" stroke-width="5"/>
       <circle cx="38" cy="-126" r="3.5" fill="#E0F2FE"/>\`
    : '';

  const browSvg = isAngry || isSurprised
    ? \`<line x1="-30" y1="-122" x2="-9" y2="-112" stroke="\${outline}" stroke-width="6.5" stroke-linecap="round"/>
       <line x1="30" y1="-122" x2="9" y2="-112" stroke="\${outline}" stroke-width="6.5" stroke-linecap="round"/>\`
    : isThinking
    ? \`<line x1="-30" y1="-120" x2="-9" y2="-122" stroke="\${outline}" stroke-width="6" stroke-linecap="round"/>
       <line x1="9" y1="-124" x2="30" y2="-116" stroke="\${outline}" stroke-width="6" stroke-linecap="round"/>\`
    : '';

  if (charObj.style === 'stickman') {
    return \`
      <svg width="360" height="500" viewBox="-180 -290 360 380" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="0" cy="54" rx="74" ry="16" fill="rgba(15,23,42,0.34)"/>
        <g transform="translate(0, \${bobY.toFixed(1)})">
          <line x1="-22" y1="-16" x2="-26" y2="48" stroke="\${outline}" stroke-width="11" stroke-linecap="round"/>
          <line x1="22" y1="-16" x2="26" y2="48" stroke="\${outline}" stroke-width="11" stroke-linecap="round"/>
          <ellipse cx="-28" cy="50" rx="18" ry="9" fill="\${pantsColor}" stroke="\${outline}" stroke-width="6"/>
          <ellipse cx="28" cy="50" rx="18" ry="9" fill="\${pantsColor}" stroke="\${outline}" stroke-width="6"/>
          <line x1="0" y1="-92" x2="0" y2="-16" stroke="\${outline}" stroke-width="11" stroke-linecap="round"/>
          <path d="M 0 -76 Q -54 -44 \${-58} \${(-10 + armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10" stroke-linecap="round"/>
          <path d="M 0 -76 Q 54 -44 \${58} \${(-10 - armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10" stroke-linecap="round"/>
          <circle cx="0" cy="-130" r="52" fill="\${headColor}" stroke="\${outline}" stroke-width="8"/>
          \${hatSvg}
          <ellipse cx="-17" cy="-106" rx="7.5" ry="9.5" fill="\${outline}"/>
          <ellipse cx="17" cy="-106" rx="7.5" ry="9.5" fill="\${outline}"/>
          \${browSvg}
          <ellipse cx="0" cy="-84" rx="\${mouthRx}" ry="\${mouthRy}" fill="#7F1D1D" stroke="\${outline}" stroke-width="5.5"/>
          \${sweatSvg}
        </g>
      </svg>\`;
  }

  // Phong cách chuẩn: bean-cartoon (đầu tròn trắng, thân bean cel-shaded, cổ áo vàng, tay chân mực đậm)
  return \`
    <svg width="380" height="520" viewBox="-190 -300 380 400" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="0" cy="56" rx="84" ry="18" fill="rgba(15,23,42,0.36)"/>
      <g transform="translate(0, \${bobY.toFixed(1)})">
        <!-- Chân & giày -->
        <line x1="-22" y1="-12" x2="-22" y2="48" stroke="\${outline}" stroke-width="11.5" stroke-linecap="round"/>
        <line x1="22" y1="-12" x2="22" y2="48" stroke="\${outline}" stroke-width="11.5" stroke-linecap="round"/>
        <ellipse cx="-26" cy="52" rx="22" ry="10.5" fill="\${pantsColor}" stroke="\${outline}" stroke-width="6"/>
        <ellipse cx="26" cy="52" rx="22" ry="10.5" fill="\${pantsColor}" stroke="\${outline}" stroke-width="6"/>

        <!-- Thân hình hạt đậu + bóng cel-shaded -->
        <rect x="-44" y="-96" width="88" height="94" rx="42" fill="\${shirtColor}" stroke="\${outline}" stroke-width="8"/>
        <path d="M 16 -90 C 38 -74, 42 -26, 18 -6 L 34 -10 C 44 -30, 44 -72, 26 -88 Z" fill="rgba(15,23,42,0.18)"/>
        <!-- Cổ áo nổi -->
        <path d="M -20 -94 Q 0 -80 20 -94" fill="none" stroke="#FACC15" stroke-width="7" stroke-linecap="round"/>

        <!-- Tay nét mực đậm + bàn tay -->
        <path d="M -42 -72 Q -68 -34 \${-58} \${(2 + armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10.5" stroke-linecap="round"/>
        <path d="M 42 -72 Q 68 -34 \${58} \${(2 - armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10.5" stroke-linecap="round"/>
        <ellipse cx="-58" cy="\${(4 + armWave).toFixed(1)}" rx="10.5" ry="8.5" fill="\${outline}"/>
        <ellipse cx="58" cy="\${(4 - armWave).toFixed(1)}" rx="10.5" ry="8.5" fill="\${outline}"/>

        <!-- Đầu tròn + bóng nhẹ mép phải -->
        <circle cx="0" cy="-134" r="58" fill="\${headColor}" stroke="\${outline}" stroke-width="8"/>
        <path d="M 28 -182 A 56 56 0 0 1 28 -86 A 48 56 0 0 0 28 -182 Z" fill="rgba(148,163,184,0.22)"/>
        \${hatSvg}

        <!-- Mắt oval to rõ + lông mày -->
        <ellipse cx="-18" cy="-124" rx="7.5" ry="\${isSurprised ? 10.5 : 9.5}" fill="\${outline}"/>
        <ellipse cx="18" cy="-124" rx="7.5" ry="\${isSurprised ? 10.5 : 9.5}" fill="\${outline}"/>
        <circle cx="-16" cy="-128" r="2.2" fill="#FFFFFF"/>
        <circle cx="20" cy="-128" r="2.2" fill="#FFFFFF"/>
        \${browSvg}

        <!-- Miệng lip-sync -->
        \${isHappy && mouthOpen < 0.15
          ? \`<path d="M -17 -100 Q 0 -83 17 -100" fill="none" stroke="\${outline}" stroke-width="6.5" stroke-linecap="round"/>\`
          : \`<ellipse cx="0" cy="-98" rx="\${mouthRx}" ry="\${mouthRy}" fill="#7F1D1D" stroke="\${outline}" stroke-width="5.5"/>\`
        }
        \${sweatSvg}
      </g>
    </svg>\`;
}
`;

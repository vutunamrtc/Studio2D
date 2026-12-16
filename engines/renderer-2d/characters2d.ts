/**
 * Bộ dựng nhân vật 2D Sticker Rig (viền trắng decal dày, 6 kiểu mắt biểu cảm, cel-shaded).
 */
export const CHARACTER_RENDERER_JS = `
function buildEyesSvg(emotion, outline) {
  if (emotion === 'calm') {
    return \`
      <path d="M -28 -126 Q -18 -122 -8 -126" fill="none" stroke="\${outline}" stroke-width="6" stroke-linecap="round"/>
      <path d="M 8 -126 Q 18 -122 28 -126" fill="none" stroke="\${outline}" stroke-width="6" stroke-linecap="round"/>
      <line x1="-26" y1="-142" x2="-8" y2="-138" stroke="\${outline}" stroke-width="5.5" stroke-linecap="round"/>
      <line x1="26" y1="-142" x2="8" y2="-138" stroke="\${outline}" stroke-width="5.5" stroke-linecap="round"/>
    \`;
  }
  if (emotion === 'tired' || emotion === 'thinking') {
    // Mắt mí nửa chừng (half-lidded) cực có hồn
    return \`
      <ellipse cx="-18" cy="-124" rx="13" ry="10" fill="#FFFFFF" stroke="\${outline}" stroke-width="4.5"/>
      <ellipse cx="18" cy="-124" rx="13" ry="10" fill="#FFFFFF" stroke="\${outline}" stroke-width="4.5"/>
      <circle cx="-17" cy="-122" r="4.5" fill="\${outline}"/>
      <circle cx="19" cy="-122" r="4.5" fill="\${outline}"/>
      <path d="M -33 -129 L -3 -125 L -5 -137 L -31 -137 Z" fill="rgba(0,0,0,0.12)"/>
      <line x1="-32" y1="-129" x2="-4" y2="-125" stroke="\${outline}" stroke-width="6" stroke-linecap="round"/>
      <line x1="4" y1="-125" x2="32" y2="-129" stroke="\${outline}" stroke-width="6" stroke-linecap="round"/>
      <line x1="-28" y1="-144" x2="-8" y2="-140" stroke="\${outline}" stroke-width="5.5" stroke-linecap="round"/>
      <line x1="8" y1="-140" x2="28" y2="-144" stroke="\${outline}" stroke-width="5.5" stroke-linecap="round"/>
    \`;
  }
  if (emotion === 'surprised' || emotion === 'sweat') {
    // Mắt tròn trắng đen mở to
    return \`
      <circle cx="-19" cy="-124" r="14" fill="#FFFFFF" stroke="\${outline}" stroke-width="4.5"/>
      <circle cx="19" cy="-124" r="14" fill="#FFFFFF" stroke="\${outline}" stroke-width="4.5"/>
      <circle cx="-18" cy="-124" r="6" fill="\${outline}"/>
      <circle cx="18" cy="-124" r="6" fill="\${outline}"/>
      <circle cx="-16" cy="-126" r="2" fill="#FFFFFF"/>
      <circle cx="20" cy="-126" r="2" fill="#FFFFFF"/>
      <line x1="-29" y1="-146" x2="-9" y2="-142" stroke="\${outline}" stroke-width="5.5" stroke-linecap="round"/>
      <line x1="29" y1="-146" x2="9" y2="-142" stroke="\${outline}" stroke-width="5.5" stroke-linecap="round"/>
    \`;
  }
  const angryBrows = emotion === 'angry'
    ? \`<line x1="-30" y1="-142" x2="-8" y2="-134" stroke="\${outline}" stroke-width="6.5" stroke-linecap="round"/>
       <line x1="30" y1="-142" x2="8" y2="-134" stroke="\${outline}" stroke-width="6.5" stroke-linecap="round"/>\`
    : \`<line x1="-28" y1="-144" x2="-10" y2="-145" stroke="\${outline}" stroke-width="5" stroke-linecap="round"/>
       <line x1="10" y1="-145" x2="28" y2="-144" stroke="\${outline}" stroke-width="5" stroke-linecap="round"/>\`;
  return \`
    <ellipse cx="-18" cy="-125" rx="8.5" ry="10.5" fill="\${outline}"/>
    <ellipse cx="18" cy="-125" rx="8.5" ry="10.5" fill="\${outline}"/>
    <circle cx="-15.5" cy="-129" r="2.6" fill="#FFFFFF"/>
    <circle cx="20.5" cy="-129" r="2.6" fill="#FFFFFF"/>
    \${angryBrows}
  \`;
}

function buildCharacterSvg(charObj, state) {
  const app = charObj.appearance || {};
  const headColor = app.headColor || '#F6C99E';
  const shirtColor = app.shirtColor || '#1D4ED8';
  const pantsColor = app.pantsColor || '#1E293B';
  const outline = app.outlineColor || '#111827';
  const hat = app.hat || 'none';
  const hatColor = app.hatColor || '#DC2626';
  const hairColor = app.hairColor || '#451A03';
  const topStyle = app.topStyle || 'tshirt';
  const accessory = app.accessory || 'none';
  const scarfColor = app.scarfColor || '#DC2626';
  const apronColor = app.apronColor || '#FEF3C7';
  const useSticker = app.stickerOutline !== false;

  const mouthOpen = state.mouthOpen || 0;
  const mouthRy = 5 + Math.round(mouthOpen * 16);
  const mouthRx = 10 + Math.round(mouthOpen * 8);
  const isHappy = state.emotion === 'happy' || state.emotion === 'laugh' || state.emotion === 'calm';
  const bobY = state.isSpeaking ? Math.sin(state.timeMs / 95) * 4 : Math.sin(state.timeMs / 440) * 1.5;
  const armWave = state.isSpeaking ? Math.sin(state.timeMs / 135) * 16 : Math.sin(state.timeMs / 600) * 3;
  const hairTipTilt = Math.sin(state.timeMs / 240) * 4;

  const hatSvg = hat === 'cap'
    ? \`<g>
        <path d="M -56 -144 C -54 -206, 54 -206, 56 -144 Q 0 -136 -56 -144 Z" fill="\${hatColor}" stroke="\${outline}" stroke-width="8" stroke-linejoin="round"/>
        <path d="M -56 -144 Q 12 -134 78 -140 Q 58 -154 22 -148 Z" fill="\${hatColor}" stroke="\${outline}" stroke-width="8" stroke-linejoin="round"/>
       </g>\`
    : hat === 'non-la'
    ? \`<polygon points="0,-212 -86,-138 86,-138" fill="#FDE68A" stroke="\${outline}" stroke-width="7" stroke-linejoin="round"/>\`
    : \`<g>
        <!-- Tóc mái + chỏm ăng-ten đặc trưng -->
        <path d="M -40 -174 Q -24 -192 -8 -178 Q 8 -192 24 -178 Q 38 -186 44 -170 Q 0 -184 -40 -174 Z" fill="\${hairColor}" stroke="\${outline}" stroke-width="5" stroke-linejoin="round"/>
        <line x1="2" y1="-190" x2="\${(14 + hairTipTilt).toFixed(1)}" y2="-212" stroke="\${outline}" stroke-width="5.5" stroke-linecap="round"/>
       </g>\`;

  const torsoFill = topStyle === 'lab-coat' ? '#F8FAFC' : shirtColor;
  const outfitDetailSvg = topStyle === 'apron'
    ? \`<rect x="-20" y="-82" width="40" height="76" rx="6" fill="\${apronColor}" stroke="\${outline}" stroke-width="5"/>\`
    : topStyle === 'dress-shirt' || topStyle === 'vest'
    ? \`<polygon points="-18,-96 18,-96 0,-64" fill="#FFFFFF" stroke="\${outline}" stroke-width="4.5"/>\`
    : '';
  const neckAccessorySvg = accessory === 'tie'
    ? \`<polygon points="-6,-86 6,-86 8,-44 0,-32 -8,-44" fill="\${scarfColor}" stroke="\${outline}" stroke-width="4"/>\`
    : accessory === 'scarf'
    ? \`<polygon points="-24,-96 24,-96 0,-66" fill="\${scarfColor}" stroke="\${outline}" stroke-width="5" stroke-linejoin="round"/>\`
    : '';
  const glassesSvg = (app.glasses || accessory === 'glasses')
    ? \`<g fill="rgba(224,242,254,0.35)" stroke="\${outline}" stroke-width="4">
        <circle cx="-18" cy="-125" r="15"/>
        <circle cx="18" cy="-125" r="15"/>
        <line x1="-3" y1="-125" x2="3" y2="-125"/>
       </g>\`
    : '';

  const sweatSvg = state.emotion === 'sweat'
    ? \`<path d="M 44 -152 C 56 -132, 58 -116, 44 -111 C 30 -116, 32 -132, 44 -152 Z" fill="#38BDF8" stroke="\${outline}" stroke-width="5"/>\`
    : '';

  const filterDef = useSticker
    ? \`<defs>
        <filter id="sticker-white" x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius="6"/>
          <feFlood flood-color="#FFFFFF" flood-opacity="0.96" result="WHITE"/>
          <feComposite in="WHITE" in2="DILATED" operator="in" result="OUTLINE"/>
          <feMerge>
            <feMergeNode in="OUTLINE"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
       </defs>\`
    : '';

  const filterAttr = useSticker ? 'filter="url(#sticker-white)"' : '';

  if (charObj.style === 'stickman') {
    return \`
      <svg width="380" height="520" viewBox="-190 -300 380 400" xmlns="http://www.w3.org/2000/svg">
        \${filterDef}
        <ellipse cx="0" cy="56" rx="74" ry="16" fill="rgba(15,23,42,0.38)"/>
        <g \${filterAttr} transform="translate(0, \${bobY.toFixed(1)})">
          <line x1="-22" y1="-16" x2="-26" y2="48" stroke="\${outline}" stroke-width="11" stroke-linecap="round"/>
          <line x1="22" y1="-16" x2="26" y2="48" stroke="\${outline}" stroke-width="11" stroke-linecap="round"/>
          <line x1="0" y1="-92" x2="0" y2="-16" stroke="\${outline}" stroke-width="11" stroke-linecap="round"/>
          <path d="M 0 -76 Q -54 -44 \${-58} \${(-10 + armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10" stroke-linecap="round"/>
          <path d="M 0 -76 Q 54 -44 \${58} \${(-10 - armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10" stroke-linecap="round"/>
          <circle cx="0" cy="-134" r="56" fill="\${headColor}" stroke="\${outline}" stroke-width="8"/>
          \${hatSvg}
          \${buildEyesSvg(state.emotion, outline)}
        \${glassesSvg}
          <ellipse cx="0" cy="-98" rx="\${mouthRx}" ry="\${mouthRy}" fill="#7F1D1D" stroke="\${outline}" stroke-width="5.5"/>
          \${sweatSvg}
        </g>
      </svg>\`;
  }

  return \`
    <svg width="400" height="540" viewBox="-200 -310 400 410" xmlns="http://www.w3.org/2000/svg">
      \${filterDef}
      <ellipse cx="0" cy="58" rx="86" ry="18" fill="rgba(0,0,0,0.42)"/>
      <g \${filterAttr} transform="translate(0, \${bobY.toFixed(1)})">
        <line x1="-22" y1="-12" x2="-22" y2="48" stroke="\${outline}" stroke-width="11.5" stroke-linecap="round"/>
        <line x1="22" y1="-12" x2="22" y2="48" stroke="\${outline}" stroke-width="11.5" stroke-linecap="round"/>
        <ellipse cx="-26" cy="52" rx="22" ry="10.5" fill="\${pantsColor}" stroke="\${outline}" stroke-width="6"/>
        <ellipse cx="26" cy="52" rx="22" ry="10.5" fill="\${pantsColor}" stroke="\${outline}" stroke-width="6"/>

        <!-- Thân áo + chi tiết trang phục -->
        <rect x="-46" y="-98" width="92" height="96" rx="44" fill="\${torsoFill}" stroke="\${outline}" stroke-width="8"/>
        \${outfitDetailSvg}
        \${neckAccessorySvg}

        <!-- Tay -->
        <path d="M -44 -72 Q -70 -34 \${-58} \${(2 + armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10.5" stroke-linecap="round"/>
        <path d="M 44 -72 Q 70 -34 \${58} \${(2 - armWave).toFixed(1)}" fill="none" stroke="\${outline}" stroke-width="10.5" stroke-linecap="round"/>
        <ellipse cx="-58" cy="\${(4 + armWave).toFixed(1)}" rx="10" ry="8" fill="\${outline}"/>
        <ellipse cx="58" cy="\${(4 - armWave).toFixed(1)}" rx="10" ry="8" fill="\${outline}"/>

        <!-- Đầu tròn + bóng mép phải -->
        <circle cx="0" cy="-136" r="59" fill="\${headColor}" stroke="\${outline}" stroke-width="8"/>
        <path d="M 28 -184 A 57 57 0 0 1 28 -88 A 48 57 0 0 0 28 -184 Z" fill="rgba(15,23,42,0.14)"/>
        \${hatSvg}
        \${buildEyesSvg(state.emotion, outline)}
        \${glassesSvg}

        \${isHappy && mouthOpen < 0.15
          ? \`<path d="M -16 -98 Q 0 -84 16 -98" fill="none" stroke="\${outline}" stroke-width="6.5" stroke-linecap="round"/>\`
          : \`<ellipse cx="0" cy="-98" rx="\${mouthRx}" ry="\${mouthRy}" fill="#7F1D1D" stroke="\${outline}" stroke-width="5.5"/>\`
        }
        \${sweatSvg}
      </g>
    </svg>\`;
}
`;

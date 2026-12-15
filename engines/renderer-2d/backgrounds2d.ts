/**
 * Bộ dựng bối cảnh 2.5D có chiều sâu + Lớp bàn/tiền cảnh che thân dưới + Ánh sáng glow + Vignette.
 */
export const BACKGROUND_RENDERER_JS = `
function buildSvgBackground(presetId, parallaxX, W, H) {
  const IS_LANDSCAPE = W > H;
  const horizonY = Math.round(H * (IS_LANDSCAPE ? 0.60 : 0.56));
  const sidewalkY = Math.round(H * (IS_LANDSCAPE ? 0.72 : 0.70));
  const pxFar = (parallaxX * 0.16).toFixed(1);
  const pxMid = (parallaxX * 0.32).toFixed(1);

  if (presetId === 'room' || presetId === 'office') {
    const isRoom = presetId === 'room';
    const wallA = isRoom ? '#2A3342' : '#CBD5E1';
    const wallB = isRoom ? '#1E2633' : '#94A3B8';
    const floorA = isRoom ? '#5C3A21' : '#64748B';
    const plankStroke = isRoom ? '#2B180B' : '#334155';
    const winBg = isRoom ? '#1E3A5F' : '#BAE6FD';
    const wallLineY = Math.round(H * 0.54);

    // Sọc tường dọc
    const wallStripes = [];
    for (let x = -40; x < W + 80; x += 56) {
      wallStripes.push(\`<rect x="\${x}" y="0" width="26" height="\${wallLineY}" fill="rgba(0,0,0,0.12)"/>\`);
    }
    // Ván sàn gỗ phối cảnh
    const floorLines = [];
    for (let y = wallLineY + 50; y < H + 40; y += 68) {
      floorLines.push(\`<line x1="-80" y1="\${y}" x2="\${W + 80}" y2="\${y}" stroke="\${plankStroke}" stroke-width="5" opacity="0.75"/>\`);
    }

    return \`
      <svg width="\${W}" height="\${H}" viewBox="0 0 \${W} \${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="roomWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="\${wallA}"/>
            <stop offset="100%" stop-color="\${wallB}"/>
          </linearGradient>
        </defs>
        <rect width="\${W}" height="\${wallLineY}" fill="url(#roomWall)"/>
        \${wallStripes.join('')}

        <g transform="translate(\${pxFar}, 0)">
          <!-- Cửa sổ + Rèm xanh -->
          <rect x="\${Math.round(W * 0.08)}" y="\${Math.round(H * 0.06)}" width="\${Math.round(W * 0.36)}" height="\${Math.round(H * 0.28)}" fill="\${winBg}" stroke="#94A3B8" stroke-width="10"/>
          <line x1="\${Math.round(W * 0.26)}" y1="\${Math.round(H * 0.06)}" x2="\${Math.round(W * 0.26)}" y2="\${Math.round(H * 0.34)}" stroke="#94A3B8" stroke-width="8"/>
          <line x1="\${Math.round(W * 0.08)}" y1="\${Math.round(H * 0.20)}" x2="\${Math.round(W * 0.44)}" y2="\${Math.round(H * 0.20)}" stroke="#94A3B8" stroke-width="8"/>
          <rect x="\${Math.round(W * 0.04)}" y="\${Math.round(H * 0.05)}" width="46" height="\${Math.round(H * 0.30)}" rx="8" fill="#1D4ED8" stroke="#0F172A" stroke-width="4"/>
          <rect x="\${Math.round(W * 0.41)}" y="\${Math.round(H * 0.05)}" width="46" height="\${Math.round(H * 0.30)}" rx="8" fill="#1D4ED8" stroke="#0F172A" stroke-width="4"/>

          <!-- Đồng hồ treo tường -->
          <circle cx="\${Math.round(W * 0.80)}" cy="\${Math.round(H * 0.14)}" r="66" fill="#E2E8F0" stroke="#A16207" stroke-width="10"/>
          <line x1="\${Math.round(W * 0.80)}" y1="\${Math.round(H * 0.14)}" x2="\${Math.round(W * 0.80) - 24}" y2="\${Math.round(H * 0.14) - 28}" stroke="#0F172A" stroke-width="6" stroke-linecap="round"/>
          <line x1="\${Math.round(W * 0.80)}" y1="\${Math.round(H * 0.14)}" x2="\${Math.round(W * 0.80) + 32}" y2="\${Math.round(H * 0.14) - 8}" stroke="#0F172A" stroke-width="5" stroke-linecap="round"/>
        </g>

        <!-- Tủ gỗ phía sau -->
        <g transform="translate(\${pxMid}, 0)">
          <rect x="20" y="\${wallLineY - 190}" width="\${Math.round(W * 0.42)}" height="210" rx="6" fill="#3B2313" stroke="#0F172A" stroke-width="6"/>
          <circle cx="\${Math.round(W * 0.21)}" cy="\${wallLineY - 90}" r="6" fill="#FACC15"/>
          <circle cx="\${Math.round(W * 0.25)}" cy="\${wallLineY - 90}" r="6" fill="#FACC15"/>
        </g>

        <!-- Sàn gỗ + Thảm đỏ viền vàng -->
        <rect x="-80" y="\${wallLineY}" width="\${W + 160}" height="\${H - wallLineY + 40}" fill="\${floorA}" stroke="#0F172A" stroke-width="6"/>
        \${floorLines.join('')}
        <polygon points="\${Math.round(W * 0.08)},\${Math.round(H * 0.66)} \${Math.round(W * 0.92)},\${Math.round(H * 0.66)} \${Math.round(W * 0.96)},\${Math.round(H * 0.84)} \${Math.round(W * 0.04)},\${Math.round(H * 0.84)}" fill="#7F1D1D" stroke="#CA8A04" stroke-width="10"/>
      </svg>\`;
  }

  if (presetId === 'park') {
    return \`
      <svg width="\${W}" height="\${H}" viewBox="0 0 \${W} \${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="skyPark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38BDF8"/>
            <stop offset="100%" stop-color="#BAE6FD"/>
          </linearGradient>
        </defs>
        <rect width="\${W}" height="\${H}" fill="url(#skyPark)"/>
        <g transform="translate(\${pxFar}, 0)" opacity="0.9">
          <ellipse cx="\${W * 0.22}" cy="\${H * 0.14}" rx="120" ry="44" fill="#FFFFFF" stroke="#0F172A" stroke-width="4"/>
          <ellipse cx="\${W * 0.74}" cy="\${H * 0.20}" rx="140" ry="50" fill="#FFFFFF" stroke="#0F172A" stroke-width="4"/>
          <path d="M -80 \${horizonY} Q \${W * 0.25} \${horizonY - 120} \${W * 0.55} \${horizonY - 40} T \${W + 80} \${horizonY} L \${W + 80} \${H} L -80 \${H} Z" fill="#86EFAC" stroke="#0F172A" stroke-width="5"/>
        </g>
        <g transform="translate(\${pxMid}, 0)">
          <rect x="\${W * 0.14}" y="\${horizonY - 210}" width="34" height="220" fill="#92400E" stroke="#0F172A" stroke-width="6"/>
          <circle cx="\${W * 0.14 + 17}" cy="\${horizonY - 240}" r="110" fill="#22C55E" stroke="#0F172A" stroke-width="6"/>
          <rect x="\${W * 0.80}" y="\${horizonY - 190}" width="32" height="200" fill="#92400E" stroke="#0F172A" stroke-width="6"/>
          <circle cx="\${W * 0.80 + 16}" cy="\${horizonY - 220}" r="98" fill="#16A34A" stroke="#0F172A" stroke-width="6"/>
        </g>
        <rect x="-80" y="\${horizonY}" width="\${W + 160}" height="\${H - horizonY + 40}" fill="#4ADE80" stroke="#0F172A" stroke-width="6"/>
        <path d="M -80 \${sidewalkY} L \${W + 80} \${sidewalkY - 20} L \${W + 80} \${H + 40} L -80 \${H + 40} Z" fill="#CBD5E1" stroke="#0F172A" stroke-width="6"/>
      </svg>\`;
  }

  // road / city / night
  const isNight = presetId === 'night';
  const skyTop = isNight ? '#0F172A' : '#60A5FA';
  const skyBot = isNight ? '#1E293B' : '#BAE6FD';
  const winFill = isNight ? '#FDE047' : '#334155';
  const busLeft = Math.round(W * 0.26);
  const busTop = horizonY - 190;
  const busW = Math.round(W * 0.84);
  const tileLines = [];
  for (let i = -2; i <= 10; i++) {
    const x1 = Math.round((W / 8) * i);
    const x2 = x1 - 140;
    tileLines.push(\`<line x1="\${x1}" y1="\${sidewalkY}" x2="\${x2}" y2="\${H + 40}" stroke="#334155" stroke-width="4" opacity="0.55"/>\`);
  }

  return \`
    <svg width="\${W}" height="\${H}" viewBox="0 0 \${W} \${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyCity" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="\${skyTop}"/>
          <stop offset="100%" stop-color="\${skyBot}"/>
        </linearGradient>
      </defs>
      <rect width="\${W}" height="\${H}" fill="url(#skyCity)"/>
      <g transform="translate(\${pxFar}, 0)">
        <rect x="-40" y="60" width="\${W * 0.56}" height="\${horizonY - 40}" fill="#94A3B8" stroke="#0F172A" stroke-width="6"/>
        <rect x="\${W * 0.52}" y="20" width="\${W * 0.52}" height="\${horizonY}" fill="#A8A29E" stroke="#0F172A" stroke-width="6"/>
        <rect x="\${W * 0.58}" y="80" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <rect x="\${W * 0.74}" y="80" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <rect x="\${W * 0.58}" y="220" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <rect x="\${W * 0.74}" y="220" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <rect x="-20" y="210" width="\${W * 0.42}" height="96" fill="#78350F" stroke="#0F172A" stroke-width="6"/>
        <rect x="20" y="232" width="\${W * 0.34}" height="52" fill="#92400E" stroke="#0F172A" stroke-width="4"/>
        <polygon points="-30,306 \${W * 0.44},306 \${W * 0.48},380 -30,380" fill="#B91C1C" stroke="#0F172A" stroke-width="6"/>
        <polygon points="40,306 110,306 125,380 45,380" fill="#1D4ED8" stroke="#0F172A" stroke-width="4"/>
        <polygon points="180,306 250,306 265,380 185,380" fill="#1D4ED8" stroke="#0F172A" stroke-width="4"/>
        <rect x="-20" y="380" width="\${W * 0.46}" height="\${horizonY - 380}" fill="#475569" stroke="#0F172A" stroke-width="6"/>
      </g>
      <rect x="-80" y="\${horizonY}" width="\${W + 160}" height="\${sidewalkY - horizonY + 20}" fill="#475569" stroke="#0F172A" stroke-width="6"/>
      <g transform="translate(\${pxMid}, 0)">
        <rect x="\${busLeft}" y="\${busTop}" width="\${busW}" height="260" rx="28" fill="#1D4ED8" stroke="#0F172A" stroke-width="7"/>
        <rect x="\${busLeft + 4}" y="\${busTop + 150}" width="\${busW - 8}" height="28" fill="#FACC15" stroke="#0F172A" stroke-width="4"/>
        <rect x="\${busLeft + 34}" y="\${busTop + 26}" width="170" height="106" rx="12" fill="#93C5FD" stroke="#0F172A" stroke-width="6"/>
        <rect x="\${busLeft + 224}" y="\${busTop + 26}" width="190" height="106" rx="12" fill="#93C5FD" stroke="#0F172A" stroke-width="6"/>
        <rect x="\${busLeft + 434}" y="\${busTop + 26}" width="190" height="106" rx="12" fill="#93C5FD" stroke="#0F172A" stroke-width="6"/>
        <circle cx="\${busLeft + 150}" cy="\${busTop + 256}" r="48" fill="#1E293B" stroke="#0F172A" stroke-width="7"/>
        <circle cx="\${busLeft + 150}" cy="\${busTop + 256}" r="22" fill="#94A3B8" stroke="#0F172A" stroke-width="5"/>
        <circle cx="\${busLeft + 540}" cy="\${busTop + 256}" r="48" fill="#1E293B" stroke="#0F172A" stroke-width="7"/>
        <circle cx="\${busLeft + 540}" cy="\${busTop + 256}" r="22" fill="#94A3B8" stroke="#0F172A" stroke-width="5"/>
      </g>
      <g transform="translate(\${(parallaxX * 0.52).toFixed(1)}, 0)">
        <polygon points="-120,\${sidewalkY - 22} \${W + 120},\${sidewalkY - 22} \${W + 120},\${sidewalkY} -120,\${sidewalkY}" fill="#64748B" stroke="#0F172A" stroke-width="6"/>
        <rect x="-120" y="\${sidewalkY}" width="\${W + 240}" height="\${H - sidewalkY + 60}" fill="#94A3B8" stroke="#0F172A" stroke-width="6"/>
        \${tileLines.join('')}
      </g>
    </svg>\`;
}

function buildForegroundLayer(shot, parallaxX, W, H) {
  if (!shot.foregroundDesk) return '';
  const deskY = Math.round(H * 0.62);
  const pxFg = (parallaxX * 0.65).toFixed(1);
  const glowColor = shot.glowProp === 'lamp' ? 'rgba(147, 197, 253, 0.85)' : shot.glowProp === 'amber' ? 'rgba(251, 146, 60, 0.85)' : '';

  const propHtml = shot.glowProp === 'lamp'
    ? \`<g transform="translate(\${Math.round(W * 0.36)}, \${deskY - 120})">
        <ellipse cx="36" cy="126" rx="140" ry="44" fill="\${glowColor}" filter="blur(18px)"/>
        <rect x="10" y="18" width="52" height="106" rx="10" fill="rgba(219,234,254,0.72)" stroke="#E2E8F0" stroke-width="4"/>
        <rect x="6" y="4" width="60" height="20" rx="6" fill="#94A3B8" stroke="#0F172A" stroke-width="4"/>
        <circle cx="36" cy="52" r="16" fill="#FFFFFF"/>
       </g>\`
    : shot.glowProp === 'amber'
    ? \`<g transform="translate(\${Math.round(W * 0.44)}, \${deskY - 64})">
        <ellipse cx="28" cy="68" rx="110" ry="34" fill="\${glowColor}" filter="blur(16px)"/>
        <polygon points="28,0 56,36 42,68 12,68 0,34" fill="#F59E0B" stroke="#0F172A" stroke-width="5"/>
       </g>\`
    : '';

  return \`
    <svg width="\${W}" height="\${H}" viewBox="0 0 \${W} \${H}" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(\${pxFg}, 0)">
        <!-- Bàn gỗ tiền cảnh che phần thân dưới nhân vật -->
        <rect x="\${Math.round(W * 0.04)}" y="\${deskY}" width="\${W + 80}" height="54" rx="6" fill="#854D0E" stroke="#1E1005" stroke-width="6"/>
        <rect x="\${Math.round(W * 0.08)}" y="\${deskY + 54}" width="\${W + 40}" height="\${H - deskY}" fill="#451A03" stroke="#1E1005" stroke-width="6"/>
        <rect x="\${Math.round(W * 0.14)}" y="\${deskY + 90}" width="\${Math.round(W * 0.36)}" height="90" rx="4" fill="#5C2D12" stroke="#1E1005" stroke-width="5"/>
        <circle cx="\${Math.round(W * 0.32)}" cy="\${deskY + 135}" r="8" fill="#FACC15"/>
        <rect x="\${Math.round(W * 0.56)}" y="\${deskY + 90}" width="\${Math.round(W * 0.36)}" height="90" rx="4" fill="#5C2D12" stroke="#1E1005" stroke-width="5"/>
        <circle cx="\${Math.round(W * 0.74)}" cy="\${deskY + 135}" r="8" fill="#FACC15"/>
        \${propHtml}
      </g>
      <!-- Ghế tiền cảnh mờ ở góc dưới trái tạo chiều sâu -->
      <path d="M -20 \${Math.round(H * 0.80)} Q 160 \${Math.round(H * 0.78)} 190 \${H + 20} L -20 \${H + 20} Z" fill="#7F1D1D" opacity="0.92"/>
    </svg>\`;
}
`;

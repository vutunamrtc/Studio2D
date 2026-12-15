/**
 * Bộ dựng bối cảnh 2.5D Comic/Cartoon chi tiết (cel-shaded + phối cảnh + lớp parallax).
 * Hỗ trợ: road (phố + xe buýt + mái hiên), city, park, office, room, night.
 */
export const BACKGROUND_RENDERER_JS = `
function buildSvgBackground(presetId, parallaxX, W, H) {
  const IS_LANDSCAPE = W > H;
  const horizonY = Math.round(H * (IS_LANDSCAPE ? 0.60 : 0.56));
  const sidewalkY = Math.round(H * (IS_LANDSCAPE ? 0.72 : 0.70));
  const pxFar = (parallaxX * 0.18).toFixed(1);
  const pxMid = (parallaxX * 0.36).toFixed(1);
  const pxNear = (parallaxX * 0.55).toFixed(1);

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

  if (presetId === 'room' || presetId === 'office') {
    const wallTop = presetId === 'office' ? '#E2E8F0' : '#FEF3C7';
    const wallBot = presetId === 'office' ? '#CBD5E1' : '#FDE68A';
    const floorCol = presetId === 'office' ? '#94A3B8' : '#D97706';
    return \`
      <svg width="\${W}" height="\${H}" viewBox="0 0 \${W} \${H}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="\${wallTop}"/>
            <stop offset="100%" stop-color="\${wallBot}"/>
          </linearGradient>
        </defs>
        <rect width="\${W}" height="\${H}" fill="url(#wallGrad)"/>
        <g transform="translate(\${pxMid}, 0)">
          <rect x="\${W * 0.14}" y="\${H * 0.14}" width="\${W * 0.34}" height="\${H * 0.25}" rx="8" fill="#BAE6FD" stroke="#0F172A" stroke-width="7"/>
          <line x1="\${W * 0.31}" y1="\${H * 0.14}" x2="\${W * 0.31}" y2="\${H * 0.39}" stroke="#0F172A" stroke-width="6"/>
          <line x1="\${W * 0.14}" y1="\${H * 0.265}" x2="\${W * 0.48}" y2="\${H * 0.265}" stroke="#0F172A" stroke-width="6"/>
          <rect x="\${W * 0.60}" y="\${H * 0.18}" width="\${W * 0.26}" height="\${H * 0.18}" rx="6" fill="#FFFFFF" stroke="#0F172A" stroke-width="6"/>
        </g>
        <rect x="-80" y="\${sidewalkY - 40}" width="\${W + 160}" height="\${H - sidewalkY + 80}" fill="\${floorCol}" stroke="#0F172A" stroke-width="7"/>
        <line x1="-80" y1="\${sidewalkY + 60}" x2="\${W + 80}" y2="\${sidewalkY + 60}" stroke="rgba(15,23,42,0.22)" stroke-width="5"/>
        <line x1="-80" y1="\${sidewalkY + 170}" x2="\${W + 80}" y2="\${sidewalkY + 170}" stroke="rgba(15,23,42,0.22)" stroke-width="5"/>
      </svg>\`;
  }

  // Mặc định: road / city / night — Phố hoạt hình 2.5D có tòa nhà nhiều cửa sổ, mái hiên sọc, xe buýt & vỉa hè lát gạch
  const isNight = presetId === 'night';
  const skyTop = isNight ? '#0F172A' : '#60A5FA';
  const skyBot = isNight ? '#1E293B' : '#BAE6FD';
  const winFill = isNight ? '#FDE047' : '#334155';
  const busLeft = Math.round(W * 0.26);
  const busTop = horizonY - 190;
  const busW = Math.round(W * 0.84);

  // Vạch gạch vỉa hè phối cảnh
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

      <!-- Lớp 1 (Far): Dãy tòa nhà có cửa sổ & lan can -->
      <g transform="translate(\${pxFar}, 0)">
        <rect x="-40" y="60" width="\${W * 0.56}" height="\${horizonY - 40}" fill="#94A3B8" stroke="#0F172A" stroke-width="6"/>
        <rect x="\${W * 0.52}" y="20" width="\${W * 0.52}" height="\${horizonY}" fill="#A8A29E" stroke="#0F172A" stroke-width="6"/>
        <!-- Cửa sổ tòa nhà -->
        <rect x="\${W * 0.58}" y="80" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <rect x="\${W * 0.74}" y="80" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <rect x="\${W * 0.58}" y="220" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <rect x="\${W * 0.74}" y="220" width="76" height="110" rx="4" fill="\${winFill}" stroke="#0F172A" stroke-width="5"/>
        <!-- Mặt tiền cửa hàng + mái hiên sọc đỏ-xanh -->
        <rect x="-20" y="210" width="\${W * 0.42}" height="96" fill="#78350F" stroke="#0F172A" stroke-width="6"/>
        <rect x="20" y="232" width="\${W * 0.34}" height="52" fill="#92400E" stroke="#0F172A" stroke-width="4"/>
        <polygon points="-30,306 \${W * 0.44},306 \${W * 0.48},380 -30,380" fill="#B91C1C" stroke="#0F172A" stroke-width="6"/>
        <polygon points="40,306 110,306 125,380 45,380" fill="#1D4ED8" stroke="#0F172A" stroke-width="4"/>
        <polygon points="180,306 250,306 265,380 185,380" fill="#1D4ED8" stroke="#0F172A" stroke-width="4"/>
        <rect x="-20" y="380" width="\${W * 0.46}" height="\${horizonY - 380}" fill="#475569" stroke="#0F172A" stroke-width="6"/>
      </g>

      <!-- Lớp 2 (Mid): Đường nhựa & Xe buýt xanh sọc vàng -->
      <rect x="-80" y="\${horizonY}" width="\${W + 160}" height="\${sidewalkY - horizonY + 20}" fill="#475569" stroke="#0F172A" stroke-width="6"/>
      <g transform="translate(\${pxMid}, 0)">
        <!-- Thân xe buýt -->
        <rect x="\${busLeft}" y="\${busTop}" width="\${busW}" height="260" rx="28" fill="#1D4ED8" stroke="#0F172A" stroke-width="7"/>
        <!-- Sọc vàng -->
        <rect x="\${busLeft + 4}" y="\${busTop + 150}" width="\${busW - 8}" height="28" fill="#FACC15" stroke="#0F172A" stroke-width="4"/>
        <!-- Kính xe buýt -->
        <rect x="\${busLeft + 34}" y="\${busTop + 26}" width="170" height="106" rx="12" fill="#93C5FD" stroke="#0F172A" stroke-width="6"/>
        <rect x="\${busLeft + 224}" y="\${busTop + 26}" width="190" height="106" rx="12" fill="#93C5FD" stroke="#0F172A" stroke-width="6"/>
        <rect x="\${busLeft + 434}" y="\${busTop + 26}" width="190" height="106" rx="12" fill="#93C5FD" stroke="#0F172A" stroke-width="6"/>
        <!-- Bánh xe -->
        <circle cx="\${busLeft + 150}" cy="\${busTop + 256}" r="48" fill="#1E293B" stroke="#0F172A" stroke-width="7"/>
        <circle cx="\${busLeft + 150}" cy="\${busTop + 256}" r="22" fill="#94A3B8" stroke="#0F172A" stroke-width="5"/>
        <circle cx="\${busLeft + 540}" cy="\${busTop + 256}" r="48" fill="#1E293B" stroke="#0F172A" stroke-width="7"/>
        <circle cx="\${busLeft + 540}" cy="\${busTop + 256}" r="22" fill="#94A3B8" stroke="#0F172A" stroke-width="5"/>
      </g>

      <!-- Lớp 3 (Near): Vỉa hè lát gạch phối cảnh + bó vỉa -->
      <g transform="translate(\${pxNear}, 0)">
        <polygon points="-120,\${sidewalkY - 22} \${W + 120},\${sidewalkY - 22} \${W + 120},\${sidewalkY} -120,\${sidewalkY}" fill="#64748B" stroke="#0F172A" stroke-width="6"/>
        <rect x="-120" y="\${sidewalkY}" width="\${W + 240}" height="\${H - sidewalkY + 60}" fill="#94A3B8" stroke="#0F172A" stroke-width="6"/>
        \${tileLines.join('')}
        <line x1="-120" y1="\${sidewalkY + 95}" x2="\${W + 120}" y2="\${sidewalkY + 95}" stroke="#334155" stroke-width="4" opacity="0.55"/>
        <line x1="-120" y1="\${sidewalkY + 210}" x2="\${W + 120}" y2="\${sidewalkY + 210}" stroke="#334155" stroke-width="4" opacity="0.55"/>
        <line x1="-120" y1="\${sidewalkY + 340}" x2="\${W + 120}" y2="\${sidewalkY + 340}" stroke="#334155" stroke-width="4" opacity="0.55"/>
      </g>
    </svg>\`;
}
`;

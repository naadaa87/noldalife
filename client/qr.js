// QR 코드를 SVG 문자열로 만든다(외부 서비스 없이 화면에서 바로 생성).
import qrcode from './vendor/qrcode.mjs';

export function qrSVG(text, { margin = 2, dark = '#23262B', light = '#FFFFFF', cls = '' } = {}) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const size = n + margin * 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (qr.isDark(r, c)) {
        const s = c;
        while (c < n && qr.isDark(r, c)) c++;
        d += `M${s + margin} ${r + margin}h${c - s}v1h-${c - s}z`;
      } else {
        c++;
      }
    }
  }
  return `<svg class="qr ${cls}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="입장 QR 코드"><rect width="${size}" height="${size}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}

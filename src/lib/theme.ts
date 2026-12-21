export const colors = {
  bg: '#F6F7FB',
  card: '#FFFFFF',
  text: '#1C1C28',
  muted: '#8A8FA3',
  border: '#E4E6EF',
  primary: '#5B6CFF',
  danger: '#EB5757',
  done: '#27AE60',
};

/**
 * Dal renkleri. Yeni ana dallara bu sırayla, kullanılmayan ilk renk verilir;
 * kullanıcı paneldeki "Renk" ile değiştirebilir.
 */
export const NODE_COLORS = [
  '#5B6CFF', '#F2994A', '#27AE60', '#EB5757', '#9B51E0', '#2D9CDB',
  '#F2C94C', '#E64C9A', '#12A594', '#9A6240', '#64748B', '#8DB600',
];

const inkCache = new Map<string, string>();

/**
 * Dal renginin, beyaz zeminde yazı olarak okunabilen koyu tonu (kontrast en az 5:1).
 * Dallar canlı renkte çizilir ama sarı ya da turuncu bir kelime o renkle okunmaz.
 * Doğrusal ışıkta aynı oranla koyulttuğumuz için rengin tonu değişmez.
 */
export function inkOf(hex: string): string {
  const cached = inkCache.get(hex);
  if (cached) return cached;
  const linear = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  const k = Math.min(1, (1.05 / 5 - 0.05) / luminance);
  const ink = `#${linear
    .map((v) => {
      const d = v * k;
      const c = d <= 0.0031308 ? d * 12.92 : 1.055 * d ** (1 / 2.4) - 0.055;
      return Math.floor(c * 255).toString(16).padStart(2, '0');
    })
    .join('')}`;
  inkCache.set(hex, ink);
  return ink;
}

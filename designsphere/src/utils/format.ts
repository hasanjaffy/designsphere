export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function getInkColorForBg(hex: string): { primary: string; secondary: string; subtle: string } {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 20;
  const g = parseInt(clean.slice(2, 4), 16) || 20;
  const b = parseInt(clean.slice(4, 6), 16) || 19;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (luminance < 0.48) {
    return {
      primary: '#FAF9F6',
      secondary: '#D6D3CD',
      subtle: 'rgba(250, 249, 246, 0.28)',
    };
  }
  return {
    primary: '#141413',
    secondary: '#52524E',
    subtle: 'rgba(20, 20, 19, 0.22)',
  };
}

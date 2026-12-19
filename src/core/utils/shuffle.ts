/**
 * Thuật toán Fisher-Yates Shuffle chuẩn toán học — đảm bảo phân phối đều 100%,
 * không thiên vị vị trí đầu/cuối như Array.sort(() => Math.random() - 0.5).
 */
export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Đảo mảng và đảm bảo thứ tự mới khác với thứ tự cũ (khi có từ 2 phần tử trở lên),
 * tránh trường hợp bấm "Làm lại" bị trùng đúng thứ tự vòng trước.
 */
export function shuffleAvoidingPreviousOrder<T>(
  items: readonly T[],
  previousOrderIds: readonly string[],
  getId: (item: T) => string,
): T[] {
  if (items.length <= 1) return [...items];

  const prevKey = previousOrderIds.join(',');
  for (let attempt = 0; attempt < 5; attempt++) {
    const shuffled = fisherYatesShuffle(items);
    const nextKey = shuffled.map(getId).join(',');
    if (nextKey !== prevKey) {
      return shuffled;
    }
  }

  // Fallback: xoay vòng 1 vị trí để chắc chắn khác thứ tự cũ
  const rotated = [...items];
  const first = rotated.shift();
  if (first !== undefined) rotated.push(first);
  return rotated;
}

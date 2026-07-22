const READING_WORDS_PER_MINUTE = 225;
const SPEAKING_WORDS_PER_MINUTE = 130;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function countChars(text: string): number {
  return text.length;
}

export function estimateReadTimeMinutes(words: number): number {
  if (words === 0) return 0;
  return words / READING_WORDS_PER_MINUTE;
}

export function estimateSpeakingTimeMinutes(words: number): number {
  if (words === 0) return 0;
  return words / SPEAKING_WORDS_PER_MINUTE;
}

export function formatDuration(minutes: number): string {
  if (minutes === 0) return "0 min";
  if (minutes < 1) return "< 1 min";
  return `${Math.ceil(minutes)} min`;
}

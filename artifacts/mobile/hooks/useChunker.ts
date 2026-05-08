export function chunkText(text: string, wordsPerChunk = 40): string[] {
  const words = text.trim().split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk).join(" "));
  }
  return chunks.filter((c) => c.trim().length > 0);
}

export function useChunker() {
  return { chunkText };
}

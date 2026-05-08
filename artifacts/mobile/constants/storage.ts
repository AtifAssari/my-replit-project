export const STORAGE_KEYS = {
  LIBRARY: "pronounce_library",
  LAST_ACCESSED: "pronounce_last_accessed",
  PDF_PROGRESS: "pronounce_pdf_progress",
};

export type SourceType = "scenario" | "ocr" | "manual";

export interface LibraryItem {
  id: string;
  title: string;
  sourceType: SourceType;
  contentBody: string;
  progressPercentage: number;
  lastAccessedAt: string;
  createdAt: string;
  chunkIndex?: number;
  totalChunks?: number;
}

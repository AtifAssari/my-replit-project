import { pgTable, text, timestamp, uuid, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { libraryItemsTable } from "./library";

export const audioChunksTable = pgTable("audio_chunks", {
  id: uuid("id").primaryKey().defaultRandom(),
  libraryItemId: uuid("library_item_id")
    .notNull()
    .references(() => libraryItemsTable.id, { onDelete: "cascade" }),
  chunkIndex: integer("chunk_index").notNull(),
  storageKey: text("storage_key").notNull(),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAudioChunkSchema = createInsertSchema(audioChunksTable).omit({
  id: true,
  createdAt: true,
});

export type InsertAudioChunk = z.infer<typeof insertAudioChunkSchema>;
export type AudioChunk = typeof audioChunksTable.$inferSelect;

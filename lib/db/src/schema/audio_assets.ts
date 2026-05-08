import { pgTable, text, timestamp, uuid, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { libraryItemsTable } from "./library";

export const audioAssetsTable = pgTable("audio_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id")
    .notNull()
    .references(() => libraryItemsTable.id, { onDelete: "cascade" }),
  originalAudioUrl: text("original_audio_url").notNull(),
  proAudioUrl: text("pro_audio_url").notNull(),
  durationMs: integer("duration_ms"),
  performanceScore: integer("performance_score"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAudioAssetSchema = createInsertSchema(audioAssetsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertAudioAsset = z.infer<typeof insertAudioAssetSchema>;
export type AudioAsset = typeof audioAssetsTable.$inferSelect;

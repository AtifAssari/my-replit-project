import {
  pgTable,
  text,
  timestamp,
  uuid,
  integer,
  pgEnum,
  boolean,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const sourceTypeEnum = pgEnum("source_type", [
  "scenario",
  "ocr",
  "manual",
  "pdf",
]);

export const libraryItemsTable = pgTable("library_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  sourceType: sourceTypeEnum("source_type").notNull(),
  contentBody: text("content_body").notNull(),
  metadata: jsonb("metadata"),
  progressPercentage: integer("progress_percentage").default(0).notNull(),
  chunkIndex: integer("chunk_index").default(0).notNull(),
  totalChunks: integer("total_chunks").default(0).notNull(),
  completedBlocks: integer("completed_blocks").array().default([]).notNull(),
  isCompleted: boolean("is_completed").default(false).notNull(),
  pdfStorageKey: text("pdf_storage_key"),
  lastPageRead: integer("last_page_read").default(1),
  totalPages: integer("total_pages"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastAccessedAt: timestamp("last_accessed_at").defaultNow().notNull(),
});

export const insertLibraryItemSchema = createInsertSchema(libraryItemsTable).omit({
  id: true,
  createdAt: true,
  lastAccessedAt: true,
});

export type InsertLibraryItem = z.infer<typeof insertLibraryItemSchema>;
export type LibraryItem = typeof libraryItemsTable.$inferSelect;

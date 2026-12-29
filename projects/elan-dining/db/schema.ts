import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
export const appointments = sqliteTable(
  "appointments",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    day: text("day").notNull(),
    time: text("time").notNull(),
    resource: integer("resource").notNull(),
    guests: integer("guests").notNull(),
    status: text("status").notNull(),
    customer: text("customer"),
    contact: text("contact"),
    note: text("note"),
    selection: text("selection"),
    log: text("log"),
    created: integer("created").notNull(),
  },
  (t) => [
    uniqueIndex("slot")
      .on(t.owner, t.day, t.time, t.resource)
      .where(sql`status <> 'Cancelled'`),
  ],
);
export const catalog = sqliteTable(
  "catalog",
  {
    scope: text("scope").notNull(),
    item: integer("item").notNull(),
    price: integer("price").notNull(),
    description: text("description").notNull(),
    available: integer("available").notNull(),
    version: integer("version").notNull(),
  },
  (t) => [uniqueIndex("catalog_key").on(t.scope, t.item)],
);

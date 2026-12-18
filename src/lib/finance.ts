import { query } from "@/lib/db";
import type { RowDataPacket } from "mysql2/promise";
import { RESOURCES, type Resource } from "@/lib/resource-types";

export { RESOURCES, type Resource } from "@/lib/resource-types";

export function isResource(value: string): value is Resource {
  return Object.prototype.hasOwnProperty.call(RESOURCES, value);
}

export async function getColumns(table: Resource) {
  const rows = await query<RowDataPacket[]>(`SHOW COLUMNS FROM \`${table}\``);
  return rows.map((row) => ({
    name: String(row.Field),
    type: String(row.Type),
    nullable: row.Null === "YES",
    key: String(row.Key || ""),
    default: row.Default,
    extra: String(row.Extra || ""),
    required: row.Null !== "YES" && row.Default === null && !String(row.Extra || "").includes("auto_increment"),
  }));
}

export async function getRows(table: Resource) {
  return query<RowDataPacket[]>(`SELECT * FROM \`${table}\` ORDER BY 1 DESC LIMIT 250`);
}

export function safeValue(value: unknown) {
  if (value === undefined || value === "") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return value;
}

export type RelationOption = { value: string | number; label: string };
export type RelationMap = Record<string, { table: string; options: RelationOption[] }>;

export async function getRelations(table: Resource): Promise<RelationMap> {
  const refs = await query<RowDataPacket[]>(
    `SELECT COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
     FROM information_schema.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
       AND REFERENCED_TABLE_NAME IS NOT NULL`,
    [table],
  );
  const discovered = new Map<string, { table: string; key: string }>();
  for (const ref of refs) {
    discovered.set(String(ref.COLUMN_NAME), {
      table: String(ref.REFERENCED_TABLE_NAME),
      key: String(ref.REFERENCED_COLUMN_NAME),
    });
  }
  if (!discovered.has("category_id")) {
    discovered.set("category_id", { table: "categories", key: "id" });
  }

  const entries = await Promise.all([...discovered].map(async ([column, relation]) => {
    const { table: target, key } = relation;
    if (!/^[a-zA-Z0-9_]+$/.test(target) || !/^[a-zA-Z0-9_]+$/.test(key)) return null;

    const columns = await query<RowDataPacket[]>(`SHOW COLUMNS FROM \`${target}\``);
    const names = columns.map((item) => String(item.Field));
    const preferred = ["name", "description", "title", "category", "bank_name"];
    const labelColumn = preferred.find((name) => names.includes(name) && name !== key) ||
      names.find((name) => name !== key && !name.endsWith("_at")) || key;
    const selected = [...new Set([key, labelColumn])].map((name) => `\`${name}\``).join(",");
    const rows = await query<RowDataPacket[]>(
      `SELECT ${selected} FROM \`${target}\` ORDER BY \`${key}\` DESC LIMIT 250`,
    );
    return [column, {
      table: target,
      options: rows.map((row) => ({
        value: row[key] as string | number,
        label: String(row[labelColumn] ?? row[key]),
      })),
    }] as const;
  }));

  return Object.fromEntries(entries.filter((entry): entry is NonNullable<typeof entry> => entry !== null));
}

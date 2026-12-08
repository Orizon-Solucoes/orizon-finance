import mysql, { type Pool, type RowDataPacket, type ResultSetHeader } from "mysql2/promise";

const globalForMysql = globalThis as typeof globalThis & { mysqlPool?: Pool };

function createPool(): Pool {
  const database = process.env.DB_NAME;
  if (database !== "orizon_finance") {
    throw new Error("DB_NAME deve ser exatamente orizon_finance.");
  }

  const host = process.env.DB_HOST;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;

  if (!host || ! user || !password) {
    throw new Error("Configure DB_HOST, DB_USER e DB_PASSWORD.");
  }

  const port = Number(process.env.DB_PORT || 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT deve ser uma porta válida.");
  }

  return mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 8,
    queueLimit: 0,
    ssl: { rejectUnauthorized: true },
    decimalNumbers: true,
    dateStrings: true,
  });
}

export function db(): Pool {
  if (!globalForMysql.mysqlPool) {
    globalForMysql.mysqlPool = createPool();
  }

  return globalForMysql.mysqlPool;
}

export async function query<T extends RowDataPacket[]>(
  sql: string,
  values: unknown[] = [],
): Promise<T> {
  const [rows] = await db().execute<T>(sql, values as never[]);
  return rows;
}

export async function execute(
  sql: string,
  values: unknown[] = [],
): Promise<ResultSetHeader> {
  const [result] = await db().execute<ResultSetHeader>(sql, values as never[]);
  return result;
}

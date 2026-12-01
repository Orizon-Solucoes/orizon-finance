import mysql,{type Pool,type RowDataPacket,type ResultSetHeader} from "mysql2/promise";
let pool:Pool|null=null;
function createPool(){const database=process.env.DB_NAME;if(database!=="orizon_finance")throw new Error("DB_NAME deve ser exatamente orizon_finance.");const host=process.env.DB_HOST,user=process.env.DB_USER,password=process.env.DB_PASSWORD;if(!host||!user||!password)throw new Error("Configure DB_HOST, DB_USER e DB_PASSWORD.");return mysql.createPool({host,port:Number(process.env.DB_PORT||4000),user,password,database,waitForConnections:true,connectionLimit:8,queueLimit:0,ssl:{rejectUnauthorized:true},decimalNumbers:true,dateStrings:true});}
export function db(){if(!pool)pool=createPool();return pool;}
export async function query<T extends RowDataPacket[]>(sql:string,values:unknown[]=[]):Promise<T>{const [rows]=await db().execute<T>(sql,values as never[]);return rows;}
export async function execute(sql:string,values:unknown[]=[]):Promise<ResultSetHeader>{const [result]=await db().execute<ResultSetHeader>(sql,values as never[]);return result;}

import {query} from "@/lib/db";
import type {RowDataPacket} from "mysql2/promise";
import {RESOURCES,type Resource} from "@/lib/resource-types";
export {RESOURCES,type Resource} from "@/lib/resource-types";
export function isResource(v:string):v is Resource{return Object.prototype.hasOwnProperty.call(RESOURCES,v);}
export async function getColumns(table:Resource){const rows=await query<RowDataPacket[]>(`SHOW COLUMNS FROM \`${table}\``);return rows.map(r=>({name:String(r.Field),type:String(r.Type),nullable:r.Null==="YES",key:String(r.Key||""),default:r.Default,extra:String(r.Extra||""),required:r.Null!=="YES"&&r.Default===null&&!String(r.Extra||"").includes("auto_increment")}));}
export async function getRows(table:Resource){return query<RowDataPacket[]>(`SELECT * FROM \`${table}\` ORDER BY 1 DESC LIMIT 250`);}
export function safeValue(value:unknown){if(value===undefined||value==="")return null;if(typeof value==="string"&&value.trim()==="")return null;return value;}
export async function getRelations(_table:Resource){return {};}

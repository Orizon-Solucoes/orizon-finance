import {query} from "@/lib/db";
import type {RowDataPacket} from "mysql2/promise";
import {RESOURCES,type Resource} from "@/lib/resource-types";
export {RESOURCES,type Resource} from "@/lib/resource-types";
export function isResource(v:string):v is Resource{return Object.prototype.hasOwnProperty.call(RESOURCES,v);}
export async function getColumns(table:Resource){const rows=await query<RowDataPacket[]>(`SHOW COLUMNS FROM \`${table}\``);return rows.map(r=>({name:String(r.Field),type:String(r.Type),nullable:r.Null==="YES",key:String(r.Key||""),default:r.Default,extra:String(r.Extra||""),required:r.Null!=="YES"&&r.Default===null&&!String(r.Extra||"").includes("auto_increment")}));}
export async function getRows(table:Resource){return query<RowDataPacket[]>(`SELECT * FROM \`${table}\` ORDER BY 1 DESC LIMIT 250`);}
export function safeValue(value:unknown){if(value===undefined||value==="")return null;if(typeof value==="string"&&value.trim()==="")return null;return value;}
export type RelationOption={value:string|number;label:string};
export type RelationMap=Record<string,{table:string;options:RelationOption[]}>;
export async function getRelations(table:Resource):Promise<RelationMap>{
 const refs=await query<RowDataPacket[]>(`SELECT COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND REFERENCED_TABLE_NAME IS NOT NULL`,[table]);
 const result:RelationMap={};
 const fallback:Record<string,string>={category_id:"categories",credit_card_id:"credit_cards",card_id:"credit_cards",income_source_id:"income_sources",plan_id:"installment_plans",receivable_id:"receivables"};
 const discovered=new Map<string,{table:string;key:string}>();
 for(const ref of refs)discovered.set(String(ref.COLUMN_NAME),{table:String(ref.REFERENCED_TABLE_NAME),key:String(ref.REFERENCED_COLUMN_NAME)});
 for(const [column,target] of Object.entries(fallback))if(!discovered.has(column))discovered.set(column,{table:target,key:"id"});
 for(const [column,relation] of discovered){
  const target=relation.table,key=relation.key;
  if(!/^[a-zA-Z0-9_]+$/.test(target)||!/^[a-zA-Z0-9_]+$/.test(key))continue;
  const rows=await query<RowDataPacket[]>(`SELECT * FROM \`${target}\` ORDER BY \`${key}\` DESC LIMIT 250`);
  const cols=rows[0]?Object.keys(rows[0]):[];
  const preferred=["name","description","title","bank_name","username","category","source","merchant","card_name","institution"];
  const labelColumn=preferred.find(x=>cols.includes(x)&&x!==key)||cols.find(x=>x!==key&&!x.endsWith("_at"))||key;
  result[column]={table:target,options:rows.map(row=>({value:row[key] as string|number,label:String(row[labelColumn]??row[key])}))};
 }
 return result;
}

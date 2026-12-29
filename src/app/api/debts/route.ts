import {NextRequest,NextResponse} from "next/server";
import {verifySessionToken,SESSION_COOKIE} from "@/lib/session";
import {db} from "@/lib/db";
import type {RowDataPacket,ResultSetHeader} from "mysql2/promise";

async function authenticated(req:NextRequest){return !!(await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value));}
const validDate=(value:unknown)=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value);
const money=(value:unknown)=>Math.round(Number(value)*100);
const dateAddMonth=(value:string,offset:number)=>{const [y,m,d]=value.split("-").map(Number);const target=new Date(y,m-1+offset,1);const last=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();return String(target.getFullYear())+"-"+String(target.getMonth()+1).padStart(2,"0")+"-"+String(Math.min(d,last)).padStart(2,"0");};

export async function GET(req:NextRequest){
 if(!await authenticated(req))return NextResponse.json({error:"Não autenticado."},{status:401});
 try{
  const [debts]=await db().execute<RowDataPacket[]>("SELECT * FROM personal_debts ORDER BY created_at DESC,id DESC");
  const [installments]=await db().execute<RowDataPacket[]>("SELECT * FROM personal_debt_installments ORDER BY due_date,id");
  const grouped=debts.map(debt=>{const items=installments.filter(item=>Number(item.debt_id)===Number(debt.id));return {...debt,installments:items,received_total:items.filter(x=>x.status==="received").reduce((s,x)=>s+Number(x.amount),0),pending_total:items.filter(x=>x.status!=="received").reduce((s,x)=>s+Number(x.amount),0)};});
  const pending=installments.filter(x=>x.status!=="received").reduce((s,x)=>s+Number(x.amount),0);
  const received=installments.filter(x=>x.status==="received").reduce((s,x)=>s+Number(x.amount),0);
  if(req.nextUrl.searchParams.get("summary")==="1")return NextResponse.json({pending,received,total:pending+received});
  return NextResponse.json({debts:grouped,summary:{pending,received,total:pending+received}});
 }catch(error){console.error("Debts GET:",error);return NextResponse.json({error:"Não foi possível carregar as dívidas a receber. Verifique se a migration foi executada."},{status:500});}
}

export async function POST(req:NextRequest){
 if(!await authenticated(req))return NextResponse.json({error:"Não autenticado."},{status:401});
 let body:Record<string,unknown>;try{body=await req.json();}catch{return NextResponse.json({error:"Dados inválidos."},{status:400});}
 const person=String(body.person_name||"").trim(),description=String(body.description||"").trim(),notes=String(body.notes||"").trim(),totalCents=money(body.total_amount),count=Number(body.installment_count),firstDue=String(body.first_due_date||"");
 if(!person||!description||!Number.isSafeInteger(totalCents)||totalCents<=0||!Number.isInteger(count)||count<1||count>120||!validDate(firstDue))return NextResponse.json({error:"Informe pessoa, descrição, valor total, quantidade de parcelas e primeiro vencimento válidos."},{status:400});
 const connection=await db().getConnection();
 try{
  await connection.beginTransaction();
  const [result]=await connection.execute<ResultSetHeader>("INSERT INTO personal_debts (person_name,description,total_amount,installment_count,first_due_date,notes) VALUES (?,?,?,?,?,?)",[person,description,totalCents/100,count,firstDue,notes||null]);
  const base=Math.floor(totalCents/count),remainder=totalCents%count;
  for(let i=0;i<count;i++){const cents=base+(i<remainder?1:0);await connection.execute("INSERT INTO personal_debt_installments (debt_id,installment_number,amount,due_date,status) VALUES (?,?,?,?, 'pending')",[result.insertId,i+1,cents/100,dateAddMonth(firstDue,i)]);}
  await connection.commit();return NextResponse.json({ok:true,id:result.insertId});
 }catch(error){await connection.rollback();console.error("Debts POST:",error);return NextResponse.json({error:"Não foi possível cadastrar a dívida."},{status:500});}finally{connection.release();}
}

export async function PATCH(req:NextRequest){
 if(!await authenticated(req))return NextResponse.json({error:"Não autenticado."},{status:401});
 let body:Record<string,unknown>;try{body=await req.json();}catch{return NextResponse.json({error:"Dados inválidos."},{status:400});}
 if(body.debt_id!==undefined){
  const id=Number(body.debt_id),person=String(body.person_name||"").trim(),description=String(body.description||"").trim(),notes=String(body.notes||"").trim(),totalCents=money(body.total_amount),count=Number(body.installment_count),firstDue=String(body.first_due_date||"");
  if(!Number.isInteger(id)||id<=0||!person||!description||!Number.isSafeInteger(totalCents)||totalCents<=0||!Number.isInteger(count)||count<1||count>120||!validDate(firstDue))return NextResponse.json({error:"Confira os dados da dívida."},{status:400});
  const connection=await db().getConnection();
  try{
   await connection.beginTransaction();
   const [rows]=await connection.execute<RowDataPacket[]>("SELECT id,status FROM personal_debt_installments WHERE debt_id=? ORDER BY installment_number FOR UPDATE",[id]);
   if(!rows.length){await connection.rollback();return NextResponse.json({error:"Dívida não encontrada."},{status:404});}
   if(count<rows.filter(x=>x.status==="received").length){await connection.rollback();return NextResponse.json({error:"A quantidade não pode ser menor que o número de parcelas já recebidas."},{status:400});}
   await connection.execute("UPDATE personal_debts SET person_name=?,description=?,total_amount=?,installment_count=?,first_due_date=?,notes=? WHERE id=?",[person,description,totalCents/100,count,firstDue,notes||null,id]);
   const base=Math.floor(totalCents/count),remainder=totalCents%count;
   for(let i=0;i<count;i++){
    const cents=base+(i<remainder?1:0),due=dateAddMonth(firstDue,i);
    if(i<rows.length)await connection.execute("UPDATE personal_debt_installments SET installment_number=?,amount=?,due_date=? WHERE id=?",[i+1,cents/100,due,rows[i].id]);
    else await connection.execute("INSERT INTO personal_debt_installments (debt_id,installment_number,amount,due_date,status) VALUES (?,?,?,?, 'pending')",[id,i+1,cents/100,due]);
   }
   if(rows.length>count)await connection.execute("DELETE FROM personal_debt_installments WHERE debt_id=? AND installment_number>?",[id,count]);
   await connection.commit();return NextResponse.json({ok:true});
  }catch(error){await connection.rollback();console.error("Debts UPDATE:",error);return NextResponse.json({error:"Não foi possível editar a dívida."},{status:500});}finally{connection.release();}
 }
 if(body.edit_installment===true){
  const id=Number(body.installment_id),cents=money(body.amount),due=String(body.due_date||"");
  if(!Number.isInteger(id)||id<=0||!Number.isSafeInteger(cents)||cents<=0||!validDate(due))return NextResponse.json({error:"Informe um valor e vencimento válidos."},{status:400});
  const connection=await db().getConnection();
  try{
   await connection.beginTransaction();
   const [rows]=await connection.execute<RowDataPacket[]>("SELECT debt_id FROM personal_debt_installments WHERE id=? FOR UPDATE",[id]);
   if(!rows.length){await connection.rollback();return NextResponse.json({error:"Parcela não encontrada."},{status:404});}
   await connection.execute("UPDATE personal_debt_installments SET amount=?,due_date=? WHERE id=?",[cents/100,due,id]);
   await connection.execute("UPDATE personal_debts SET total_amount=(SELECT COALESCE(SUM(amount),0) FROM personal_debt_installments WHERE debt_id=?) WHERE id=?",[rows[0].debt_id,rows[0].debt_id]);
   await connection.commit();return NextResponse.json({ok:true});
  }catch(error){await connection.rollback();console.error("Installment UPDATE:",error);return NextResponse.json({error:"Não foi possível editar a parcela."},{status:500});}finally{connection.release();}
 }
 const id=Number(body.installment_id),received=body.received===true,receivedDate=String(body.received_date||new Date().toISOString().slice(0,10));
 if(!Number.isInteger(id)||id<=0||!validDate(receivedDate))return NextResponse.json({error:"Parcela ou data inválida."},{status:400});
 try{const [result]=await db().execute<ResultSetHeader>("UPDATE personal_debt_installments SET status=?,received_date=? WHERE id=?",[received?"received":"pending",received?receivedDate:null,id]);if(!result.affectedRows)return NextResponse.json({error:"Parcela não encontrada."},{status:404});return NextResponse.json({ok:true});}
 catch(error){console.error("Debts PATCH:",error);return NextResponse.json({error:"Não foi possível atualizar a parcela."},{status:500});}
}

export async function DELETE(req:NextRequest){
 if(!await authenticated(req))return NextResponse.json({error:"Não autenticado."},{status:401});
 const id=Number(req.nextUrl.searchParams.get("id"));if(!Number.isInteger(id)||id<=0)return NextResponse.json({error:"Dívida inválida."},{status:400});
 try{const [result]=await db().execute<ResultSetHeader>("DELETE FROM personal_debts WHERE id=?",[id]);if(!result.affectedRows)return NextResponse.json({error:"Dívida não encontrada."},{status:404});return NextResponse.json({ok:true});}
 catch(error){console.error("Debts DELETE:",error);return NextResponse.json({error:"Não foi possível excluir a dívida."},{status:500});}
}

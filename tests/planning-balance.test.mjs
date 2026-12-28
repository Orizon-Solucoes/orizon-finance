import test from 'node:test';
import assert from 'node:assert/strict';
import {planningBalance} from '../src/lib/planning-balance.ts';

test('fatura paga continua sendo descontada e terceiro permanece pendente',()=>{
  const result=planningBalance([{amount:3000}],[{amount:600,status:'paid'}],
    [{amount:200,status:'pending',received_date:null}],'2026-12');
  assert.equal(result.invoiceTotal,600);
  assert.equal(result.balance,2400);
  assert.equal(result.pending,200);
  assert.equal(result.projected,2600);
});
test('recebimento entra uma vez no mês da data recebida',()=>{
  const result=planningBalance([{amount:3000}],[{amount:600,status:'paid'},{amount:100,status:'pending'}],
    [{amount:200,status:'received',received_date:'2026-12-22'},{amount:50,status:'received',received_date:'2026-11-22'}],'2026-12');
  assert.equal(result.balance,2500);
  assert.equal(result.pending,0);
  assert.equal(result.projected,2500);
});

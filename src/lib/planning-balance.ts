type Amount = {amount: number | string};
type Invoice = Amount & {status: string};
type Receivable = Amount & {status: string; received_date: string | Date | null};

export function planningBalance(salaries: Amount[], invoices: Invoice[], receivables: Receivable[], month: string) {
  const sum = (rows: Amount[]) => rows.reduce((cents, row) => cents + Math.round(Number(row.amount)*100), 0);
  const income = sum(salaries);
  // A fatura continua sendo uma despesa do mês mesmo depois de paga.
  const invoiceTotal = sum(invoices);
  const pending = sum(receivables.filter(row => row.status === "pending"));
  const received = sum(receivables.filter(row => {
    if (row.status !== "received" || !row.received_date) return false;
    const date = row.received_date instanceof Date ?
      `${row.received_date.getFullYear()}-${String(row.received_date.getMonth()+1).padStart(2,"0")}-${String(row.received_date.getDate()).padStart(2,"0")}` : row.received_date;
    return date.slice(0,7) === month;
  }));
  // A sobra considera tudo que terceiros devem, independentemente de já terem pago.
  const receivablesTotal = pending + received;
  const balance = income - invoiceTotal + receivablesTotal;
  return {income:income/100, invoiceTotal:invoiceTotal/100, pending:pending/100, received:received/100,
    receivablesTotal:receivablesTotal/100, balance:balance/100, projected:balance/100};
}

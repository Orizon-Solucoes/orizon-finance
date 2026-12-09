export const RESOURCES = {
  expenses: "Despesas",
  debts: "Dívidas",
  categories: "Categorias",
} as const;

export type Resource = keyof typeof RESOURCES;

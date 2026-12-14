export const RESOURCES = {
  expenses: "Despesas",
  categories: "Categorias",
} as const;

export type Resource = keyof typeof RESOURCES;

/** Texto do aviso de filtros; `acrescentadas` são escolas mostradas fora dos filtros (a escola em foco). */
export const textoAvisoFiltro = (schoolCount: number, acrescentadas = 0) => {
  const base = schoolCount === 1 ? "Exibindo 1 escola filtrada" : `Exibindo ${schoolCount} escolas filtradas`;
  return acrescentadas > 0 ? `${base} + ${acrescentadas}` : base;
};

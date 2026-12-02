export const MIN_DOCUMENT_QUANTITY = 0.001;

export function roundDocumentQuantity(value: number): number {
  return Number(value.toFixed(3));
}

/** Convert a localized input only after it contains a complete decimal value. */
export function parseDocumentQuantity(input: string): number {
  const text = input.trim();
  if (!/^(?:\d+|\d*[.,]\d{1,3})$/.test(text)) return Number.NaN;
  const quantity = Number(text.replace(",", "."));
  return quantity <= Number.MAX_SAFE_INTEGER / 1000 ? quantity : Number.NaN;
}

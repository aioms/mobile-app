import { DiscountType } from "@/common/enums";
import { parseDocumentQuantity, roundDocumentQuantity } from "./document-quantity";

interface ImportItem {
  quantity: number;
  costPrice: number;
  discount?: number;
  discountType?: DiscountType;
  metadata?: Record<string, unknown>;
}

export function isValidImportDiscount(discount: number, cost: number, type?: DiscountType): boolean {
  return Number.isFinite(discount) && discount >= 0 && (type === DiscountType.FIXED
    ? Number.isSafeInteger(discount) && discount <= cost
    : discount <= 100 && Math.abs(discount * 1000 - Math.round(discount * 1000)) <= 1e-8);
}

export function getImportGiftQuantity(input: string): number {
  const quantity = parseDocumentQuantity(input);
  return quantity > 0 ? quantity : Number.NaN;
}

export function isValidImportItem(item: ImportItem): boolean {
  return Number.isFinite(item.quantity) && item.quantity > 0 &&
    Number.isFinite(item.metadata?.giftQuantity ?? 0) &&
    (item.metadata?.isGift === true || isValidImportDiscount(item.discount ?? 0, item.costPrice, item.discountType));
}

export function getImportItemAmount(item: ImportItem): number {
  if (item.metadata?.isGift === true) return 0;
  const discount = item.discount || 0;
  const discountPerUnit = item.discountType === DiscountType.FIXED ? discount : item.costPrice * discount / 100;
  return Math.round(item.quantity * Math.max(0, item.costPrice - discountPerUnit));
}

export function getImportTotalQuantity(items: ImportItem[]): number {
  return roundDocumentQuantity(items.reduce((total, item) =>
    total + (item.quantity || 0) + (Number(item.metadata?.giftQuantity) || 0), 0));
}

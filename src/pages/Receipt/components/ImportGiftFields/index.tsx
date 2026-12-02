import { parseDocumentQuantity } from "@/helpers/document-quantity";

export type ImportGiftMode = "none" | "whole" | "bonus";

interface Props {
  mode: ImportGiftMode;
  quantity: string;
  onModeChange: (mode: ImportGiftMode) => void;
  onQuantityChange: (value: string) => void;
}

export default function ImportGiftFields({ mode, quantity, onModeChange, onQuantityChange }: Props) {
  const validQuantity = parseDocumentQuantity(quantity) > 0;

  return (
    <div className="col-span-2">
      <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-gray-700">
        <input type="checkbox" checked={mode === "whole"} onChange={(event) => onModeChange(event.target.checked ? "whole" : "none")} className="h-4 w-4 accent-blue-600" />
        Sản phẩm tặng/khuyến mãi (giá nhập 0)
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-gray-700">
        <input type="checkbox" checked={mode === "bonus"} onChange={(event) => onModeChange(event.target.checked ? "bonus" : "none")} className="h-4 w-4 accent-blue-600" />
        Có hàng tặng kèm cùng sản phẩm
      </label>
      {mode === "bonus" && (
        <label className="block text-xs font-medium text-gray-700">
          Số lượng tặng kèm
          <input type="text" inputMode="decimal" value={quantity} aria-invalid={!validQuantity} onChange={(event) => onQuantityChange(event.target.value)} className="mt-1 block h-11 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm" />
          {!validQuantity && <span className="mt-1 block text-red-600">Nhập số lượng dương, tối đa 3 chữ số thập phân.</span>}
        </label>
      )}
    </div>
  );
}

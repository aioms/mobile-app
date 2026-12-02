import { MIN_DOCUMENT_QUANTITY, parseDocumentQuantity, roundDocumentQuantity } from "@/helpers/document-quantity";
import { getImportGiftQuantity, getImportItemAmount } from "@/helpers/receipt-import-pricing";
import ImportGiftFields, { type ImportGiftMode } from "../ImportGiftFields";
import { formatCurrency, parseCurrencyInput, formatProductCode } from "@/helpers/formatters";
import {
  IonButton,
  IonFabButton,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
} from "@ionic/react";
import { add, remove, trash } from "ionicons/icons";
import { FC, useEffect, useState } from "react";

type Props = {
  id: string;
  productName: string;
  productCode: number;
  code: string;
  inventory: number;
  costPrice: number;
  discount: number;
  quantity?: number;
  metadata?: Record<string, unknown>;
  onRowChange?: (data: any) => void;
  onRemoveItem?: (id: string) => void;
};

const ReceiptItem: FC<Props> = ({
  id,
  productCode,
  productName,
  code,
  inventory,
  costPrice,
  discount,
  quantity: initialQuantity = 1,
  metadata,
  onRowChange,
  onRemoveItem,
}) => {
  const [quantity, setQuantity] = useState(initialQuantity);
  const [formattedCostPrice, setformattedCostPrice] = useState<string>(
    formatCurrency(costPrice)
  );
  const [newCostPrice, setNewCostPrice] = useState<number>(costPrice);
  const [discountInput, setDiscountInput] = useState(String(discount));
  const [quantityInput, setQuantityInput] = useState<string | null>(null);
  const [giftMode, setGiftMode] = useState<ImportGiftMode>(
    metadata?.isGift === true ? "whole" : Number(metadata?.giftQuantity) > 0 ? "bonus" : "none"
  );
  const [giftInput, setGiftInput] = useState(String(metadata?.giftQuantity || 1));
  const isGift = giftMode === "whole";
  const giftQuantity = giftMode === "bonus" ? getImportGiftQuantity(giftInput) : 0;
  const newDiscount = isGift || discountInput.trim() === "" ? 0 : parseDocumentQuantity(discountInput);
  const totalPrice = getImportItemAmount({ quantity, costPrice: newCostPrice, discount: newDiscount, metadata: { isGift } });

  const handleCostPriceChange = (value: string | null | undefined) => {
    if (value !== null && value !== undefined) {
      const numericValue = parseCurrencyInput(value);
      if (numericValue >= 0) {
        setNewCostPrice(numericValue);
        setformattedCostPrice(formatCurrency(numericValue));
      }
    }
  };

  useEffect(() => {
    setQuantity(initialQuantity);
  }, [initialQuantity]);

  useEffect(() => {
    onRowChange?.({
      id, productCode, productName, code, inventory, quantity,
      costPrice: isGift ? 0 : newCostPrice,
      discount: newDiscount,
      metadata: { ...metadata, isGift, giftQuantity },
      totalPrice,
    });
  }, [newCostPrice, newDiscount, quantity, isGift, giftQuantity]);

  return (
    <div className="p-4 bg-white border-b border-gray-100 last:border-b-0 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex-1 pr-2">
          <h3 className="font-medium text-gray-900 text-sm leading-tight">{productName}</h3>
          <p className="text-gray-500 text-xs mt-0.5">{formatProductCode(code || productCode)}</p>
          <div className="text-gray-500 text-xs mt-1">
            Tồn kho: <span className="font-medium">{inventory}</span>
          </div>
        </div>
        <button
          className="p-1.5 -mr-1.5 -mt-1.5 rounded-full hover:bg-red-50 transition-colors"
          onClick={() => onRemoveItem?.(id)}
          aria-label="Xóa sản phẩm"
        >
          <IonIcon icon={trash} className="text-red-500 text-lg" />
        </button>
      </div>

      {/* Inputs Section */}
      <div className="grid grid-cols-2 gap-3 mt-2">
        <ImportGiftFields mode={giftMode} quantity={giftInput} onModeChange={setGiftMode} onQuantityChange={setGiftInput} />
        <div>
          <label className="text-xs font-medium text-gray-700 mb-1 block">Giá nhập</label>
          <input
            type="text"
            aria-label="Giá nhập"
            value={isGift ? "0" : formattedCostPrice}
            disabled={isGift}
            onChange={(e) => handleCostPriceChange(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg h-9 px-3 text-sm focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-700 mb-1 block">Chiết khấu (%)</label>
          <div className="relative">
            <input
              type="text"
              inputMode="decimal"
              aria-label="Chiết khấu (%)"
              aria-invalid={!(newDiscount >= 0 && newDiscount <= 100)}
              value={isGift ? "0" : discountInput}
              disabled={isGift}
              onChange={(e) => setDiscountInput(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg h-9 pl-3 pr-6 text-sm focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">%</span>
          </div>
        </div>
      </div>

      {/* Quantity Controls and Total */}
      <div className="flex items-center justify-between pt-3 mt-1 border-t border-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-600">SL:</span>
          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg h-8 px-1">
            <button
              className="w-6 h-6 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-white rounded"
              onClick={() => setQuantity(Math.max(MIN_DOCUMENT_QUANTITY, roundDocumentQuantity(quantity - 1)))}
            >
              <IonIcon icon={remove} className="text-sm" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              aria-label="Số lượng nhập"
              className="w-14 bg-transparent text-center text-sm font-medium focus:outline-none"
              value={quantityInput ?? (Number.isFinite(quantity) ? String(quantity) : "")}
              onChange={(e) => {
                setQuantityInput(e.currentTarget.value);
                setQuantity(parseDocumentQuantity(e.currentTarget.value));
              }}
              onBlur={() => {
                if (quantity > 0) setQuantityInput(null);
              }}
            />
            <button
              className="w-6 h-6 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-white rounded"
              onClick={() => setQuantity(roundDocumentQuantity(quantity + 1))}
            >
              <IonIcon icon={add} className="text-sm" />
            </button>
          </div>
        </div>
        <div className="text-right">
          <div className="font-bold text-sm text-blue-600">
            {formatCurrency(totalPrice || 0)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiptItem;

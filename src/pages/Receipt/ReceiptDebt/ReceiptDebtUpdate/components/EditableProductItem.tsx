import { remainingReceiptQuantity } from "@/helpers/receipt-remaining-items";
import { parseDocumentQuantity } from "@/helpers/document-quantity";
import React, { useState, useEffect } from "react";
import { IonInput, IonButton, IonIcon, IonChip, useIonToast } from "@ionic/react";
import { createOutline, checkmarkOutline, closeOutline } from "ionicons/icons";

import { formatCurrency, formatCurrencyInput, parseCurrencyInput, formatProductCode } from "@/helpers/formatters";
import { useLoading } from "@/hooks/useLoading";
import useReceiptDebt from "@/hooks/apis/useReceiptDebt";
import { IEditableProductItemProps } from "../receiptDebtUpdate.d";

const EditableProductItem: React.FC<IEditableProductItemProps> = ({
  item,
  periodDate,
  debtId,
  isDisabled,
  onItemChange,
  onToggleEdit,
}) => {
  const [presentToast] = useIonToast();
  const { withLoading } = useLoading();
  const { updateReceiptPeriod } = useReceiptDebt();
  const [editValues, setEditValues] = useState({
    quantity: item.quantity.toString(),
    costPrice: formatCurrencyInput(item.costPrice.toString()),
    recipientName: item.recipientName || item.metadata?.recipientName || "",
  });
  const [errors, setErrors] = useState<{ quantity?: string; costPrice?: string }>({});

  // Reset edit values when item changes or editing is toggled
  useEffect(() => {
    if (!item.isEditing) {
      setEditValues({
        quantity: item.quantity.toString(),
        costPrice: formatCurrencyInput(item.costPrice.toString()),
        recipientName: item.recipientName || item.metadata?.recipientName || "",
      });
      setErrors({});
    }
  }, [item.isEditing, item.quantity, item.costPrice, item.recipientName, item.metadata?.recipientName]);

  const truncateProductName = (name: string, maxLength: number = 35) => {
    if (name.length <= maxLength) return name;
    return `${name.substring(0, maxLength)}...`;
  };

  const validateInputs = () => {
    const newErrors: { quantity?: string; costPrice?: string } = {};

    const quantity = parseDocumentQuantity(editValues.quantity);
    const costPrice = parseCurrencyInput(editValues.costPrice);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      newErrors.quantity = "Số lượng phải lớn hơn 0";
    }

    if (!editValues.costPrice || costPrice <= 0) {
      newErrors.costPrice = "Đơn giá phải lớn hơn 0";
    }

    if (quantity > 999999) {
      newErrors.quantity = "Số lượng không được vượt quá 999,999";
    }

    if (costPrice > 999999999) {
      newErrors.costPrice = "Đơn giá không được vượt quá 999,999,999";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateInputs()) {
      presentToast({
        message: "Vui lòng kiểm tra lại thông tin nhập",
        duration: 2000,
        position: "top",
        color: "danger",
      });
      return;
    }

    const periodId = item.receiptPeriodId;
    if (!periodId) {
      presentToast({
        message: "Không tìm thấy thông tin đợt thu của sản phẩm",
        duration: 2000,
        position: "top",
        color: "danger",
      });
      return;
    }

    const quantity = parseDocumentQuantity(editValues.quantity);
    const costPrice = parseCurrencyInput(editValues.costPrice);

    await withLoading(async () => {
      try {
        await updateReceiptPeriod(debtId, periodId, {
          items: [
            {
              receiptItemId: item.id,
              quantity,
              costPrice,
              recipientName: editValues.recipientName?.trim() || undefined,
              shipNow: item.metadata?.shipNow,
            },
          ],
        });

        // Update local state after successful API call
        onItemChange({
          id: item.id,
          quantity,
          costPrice,
          recipientName: editValues.recipientName?.trim() || undefined,
          periodDate,
        });

        onToggleEdit(item.id);

        presentToast({
          message: "Cập nhật sản phẩm thành công",
          duration: 2000,
          position: "top",
          color: "success",
        });
      } catch (error) {
        presentToast({
          message: (error as Error).message,
          duration: 3000,
          position: "top",
          color: "danger",
        });
      }
    });
  };

  const handleCancel = () => {
    setEditValues({
      quantity: item.quantity.toString(),
      costPrice: formatCurrencyInput(item.costPrice.toString()),
      recipientName: item.recipientName || item.metadata?.recipientName || "",
    });
    setErrors({});
    onToggleEdit(item.id);
  };

  const handleQuantityChange = (value: string) => {
    // Only allow numeric input
    const numericValue = value;
    setEditValues(prev => ({ ...prev, quantity: numericValue }));

    if (errors.quantity) {
      setErrors(prev => ({ ...prev, quantity: undefined }));
    }
  };

  const handleCostPriceChange = (value: string) => {
    const formattedValue = formatCurrencyInput(value);
    setEditValues(prev => ({ ...prev, costPrice: formattedValue }));

    if (errors.costPrice) {
      setErrors(prev => ({ ...prev, costPrice: undefined }));
    }
  };

  const totalPrice = item.isEditing
    ? (parseDocumentQuantity(editValues.quantity) || 0) * parseCurrencyInput(editValues.costPrice || "0")
    : item.costPrice * remainingReceiptQuantity(item);

  return (
    <div className={`rounded-lg p-4 ${item.metadata?.shipNow ? 'bg-orange-50' : 'bg-gray-50'}`}>
      {/* Product Info */}
      <div className="mb-4">
        <h4
          className="text-lg font-bold text-gray-900 mb-2 leading-snug"
          title={item.productName}
        >
          {truncateProductName(item.productName)}
        </h4>
        <div className="flex flex-col items-start space-y-2">
          <span className="text-base text-gray-600">Mã: {formatProductCode(item.code)}</span>
          {/* Show ship now badge */}
          {item.metadata?.shipNow && (
            <span className="inline-flex items-center px-3 py-1 bg-yellow-50 text-yellow-600 text-sm font-medium rounded-full">
              Giao ngay
            </span>
          )}
          {/* Show badge for returned items */}
          {(item.returnedQuantity && item.returnedQuantity > 0) ? (
            <IonChip color="warning" className="text-xs m-0">
              Đã trả: {item.returnedQuantity}
            </IonChip>
          ) : null}
        </div>
      </div>

      {/* Quantity and Price Info */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <div className="text-base font-bold text-gray-800 mb-1.5">Số lượng:</div>
          {item.isEditing ? (
            <div>
              <div className={`border rounded-lg px-3 py-2 bg-white shadow-sm focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500 ${errors.quantity ? 'border-red-500' : 'border-gray-300'}`}>
                <IonInput
                  type="text"
                  value={editValues.quantity}
                  inputMode="decimal"
                  onIonInput={(e) => handleQuantityChange(e.detail.value!)}
                  className="w-full text-base font-semibold text-gray-900"
                  placeholder="Nhập số lượng"
                />
              </div>
              {errors.quantity && (
                <div className="text-red-500 text-sm mt-1">{errors.quantity}</div>
              )}
            </div>
          ) : (
            <div className="text-lg font-bold text-gray-900">{remainingReceiptQuantity(item)}</div>
          )}
        </div>

        <div>
          <div className="text-base font-bold text-gray-800 mb-1.5">Đơn giá:</div>
          {item.isEditing ? (
            <div>
              <div className={`border rounded-lg px-3 py-2 bg-white shadow-sm focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500 ${errors.costPrice ? 'border-red-500' : 'border-gray-300'}`}>
                <IonInput
                  type="text"
                  value={editValues.costPrice}
                  onIonInput={(e) => handleCostPriceChange(e.detail.value!)}
                  className="w-full text-base font-semibold text-gray-900"
                  placeholder="Nhập đơn giá"
                />
              </div>
              {errors.costPrice && (
                <div className="text-red-500 text-sm mt-1">{errors.costPrice}</div>
              )}
            </div>
          ) : (
            <div className="text-lg font-bold text-gray-900">
              {formatCurrency(item.costPrice)}
            </div>
          )}
        </div>
      </div>

      {/* Recipient Name Info */}
      <div className="mb-4">
        <div className="text-base font-bold text-gray-800 mb-1.5">Người nhận:</div>
        {item.isEditing ? (
          <div className="border border-gray-300 rounded-lg px-3 py-2 bg-white shadow-sm focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500">
            <IonInput
              type="text"
              value={editValues.recipientName}
              onIonInput={(e) =>
                setEditValues((prev) => ({ ...prev, recipientName: e.detail.value || "" }))
              }
              className="w-full text-base font-semibold text-gray-900"
              placeholder="Nhập tên người nhận"
            />
          </div>
        ) : (
          <div className="text-base font-medium text-gray-900">
            {item.recipientName || item.metadata?.recipientName || "—"}
          </div>
        )}
      </div>

      {/* Total Price */}
      <div className="mb-4 flex justify-between items-center bg-white p-3 rounded-lg">
        <span className="text-base font-semibold text-gray-600">Tổng tiền:</span>
        <div className="text-lg font-bold text-blue-600">
          {formatCurrency(totalPrice)}
        </div>
      </div>

      {/* Edit Controls - disable for returned items */}
      {!isDisabled && !(item.returnedQuantity && item.returnedQuantity > 0) && (
        <div className="flex items-center justify-center space-x-3 mt-4">
          {item.isEditing ? (
            <>
              <IonButton
                size="default"
                color="medium"
                fill="outline"
                className="flex-1 max-w-[130px] font-semibold"
                onClick={handleCancel}
              >
                <IonIcon icon={closeOutline} slot="start" />
                Hủy
              </IonButton>
              <IonButton
                size="default"
                color="success"
                fill="solid"
                className="flex-1 max-w-[130px] font-semibold"
                onClick={handleSave}
              >
                <IonIcon icon={checkmarkOutline} slot="start" />
                Lưu
              </IonButton>
            </>
          ) : (
            <IonButton
              size="default"
              color="primary"
              fill="outline"
              className="w-full font-semibold"
              onClick={() => onToggleEdit(item.id)}
            >
              <IonIcon icon={createOutline} slot="start" />
              Chỉnh sửa
            </IonButton>
          )}
        </div>
      )}

      {/* Disabled State Message */}
      {isDisabled && (
        <div className="text-center text-sm text-gray-500 mt-2">
          Không thể chỉnh sửa do trạng thái phiếu
        </div>
      )}

      {/* Returned Item Message */}
      {(!isDisabled && item.returnedQuantity && item.returnedQuantity > 0) ? (
        <div className="text-center text-sm text-orange-500 mt-2">
          Không thể chỉnh sửa - sản phẩm đã trả hàng
        </div>
      ) : null}
    </div>
  );
};

export default EditableProductItem;
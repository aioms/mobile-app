import React, { useState, useMemo, useRef } from "react";
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonButtons,
  IonBackButton,
  IonFooter,
  IonPage,
  IonIcon,
  IonTextarea,
  IonInput,
  IonCheckbox,
  useIonModal,
  IonRippleEffect,
  IonText,
  IonSpinner,
  useIonToast,
  useIonViewWillEnter,
  useIonViewWillLeave,
} from "@ionic/react";
import { OverlayEventDetail } from "@ionic/core";
import { checkmarkCircleOutline, printOutline, search } from "ionicons/icons";
import { useHistory } from "react-router-dom";

import { useStorage } from "@/hooks";
import useReceiptDebt from "@/hooks/apis/useReceiptDebt";
import { RECEIPT_DEBT_TYPE } from "@/common/constants/receipt-debt.constant";
import { createRequestId, isHasProperty } from "@/helpers/common";
import { getDate } from "@/helpers/date";
import { formatCurrency, formatCurrencyInput, parseCurrencyInput } from "@/helpers/formatters";

import DatePicker from "@/components/DatePicker";
import ModalSelectCustomer from "@/components/ModalSelectCustomer";
import ErrorMessage from "@/components/ErrorMessage";
import ProductList from "./components/ProductList";

import "./ReceiptDebtCreate.css";

interface IProductItem {
  id: string;
  productName: string;
  productCode: number;
  code: string;
  quantity: number;
  sellingPrice: number;
  inventory?: number; // Add inventory field
  shipNow?: boolean; // Add shipNow field
  recipientName?: string;
}

const initialFormData = {
  customer: "",
  estimatedDate: getDate(new Date()).format(),
  note: "",
  isOrderRevenue: false,
  discountAmount: "0",
  vatAmount: "0",
};

const ReceiptDebtCreate: React.FC = () => {
  const history = useHistory();
  const [presentToast] = useIonToast();

  const [formData, setFormData] = useState(initialFormData);
  const [productItems, setProductItems] = useState<IProductItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const createRequestIdRef = useRef(createRequestId());

  const { getItem, removeItem } = useStorage();
  const { create: createReceiptDebt } = useReceiptDebt();

  const [selectedCustomerName, setSelectedCustomerName] = useState<string>("");

  // Modal for customer selection
  const [presentModalCustomer, dismissModalCustomer] = useIonModal(
    ModalSelectCustomer,
    {
      dismiss: (data: any, role: string) => dismissModalCustomer(data, role),
    }
  );

  const openModalSelectCustomer = () => {
    presentModalCustomer({
      onWillDismiss: async (event: CustomEvent<OverlayEventDetail>) => {
        const { role, data } = event.detail;

        if (role !== "confirm") return;

        if (!data) {
          setSelectedCustomerName("");
          handleFormChange("customer", "");
          return;
        }

        const [customerId, customerName] = data.split("__");
        setSelectedCustomerName(customerName);

        // Update form data with the selected customer ID
        handleFormChange("customer", customerId);
      },
    });
  };

  const totalAmount = useMemo(() => {
    const subtotal = Math.round(productItems.reduce((total, product) => {
      return total + product.sellingPrice * product.quantity;
    }, 0));
    return Math.max(0, subtotal - parseCurrencyInput(formData.discountAmount)) +
      parseCurrencyInput(formData.vatAmount);
  }, [productItems, formData.discountAmount, formData.vatAmount]);

  const handleFormChange = (field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.customer) {
      newErrors.customer = "Vui lòng chọn khách hàng";
    }

    if (!formData.estimatedDate) {
      newErrors.estimatedDate = "Vui lòng chọn ngày dự kiến thu";
    }

    if (productItems.length === 0) {
      newErrors.productItems = "Vui lòng chọn ít nhất 1 sản phẩm";
    }

    const subtotal = Math.round(productItems.reduce(
      (total, product) => total + product.sellingPrice * product.quantity,
      0,
    ));
    if (parseCurrencyInput(formData.discountAmount) > subtotal) {
      newErrors.discountAmount = "Chiết khấu không được lớn hơn tổng tiền hàng";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmittingRef.current) return;

    const isValid = validateForm();

    if (!isValid) {
      presentToast({
        message: "Vui lòng kiểm tra lại thông tin phiếu",
        duration: 2000,
        position: "top",
        color: "danger",
      });
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const payload = {
        type: RECEIPT_DEBT_TYPE.CUSTOMER_DEBT,
        customerId: formData.customer,
        dueDate: formData.estimatedDate,
        isOrderRevenue: formData.isOrderRevenue,
        totalAmount,
        discountAmount: parseCurrencyInput(formData.discountAmount),
        vatAmount: parseCurrencyInput(formData.vatAmount),
        note: formData.note,
        items: productItems.map((item) => ({
          productId: item.id,
          productCode: item.productCode,
          productName: item.productName,
          quantity: item.quantity,
          costPrice: item.sellingPrice,
          shipNow: item.shipNow || false, // Include shipNow flag
          recipientName: item.recipientName?.trim() || undefined,
        })),
      };

      const response = await createReceiptDebt(payload, createRequestIdRef.current);

      if (response.id) {
        await presentToast({
          message: "Tạo mới Phiếu Thu thành công",
          duration: 2000,
          position: "top",
          color: "success",
        });
      }

      // API call to create receipt debt
      history.goBack();
    } catch (error) {
      await presentToast({
        message: (error as Error).message || "Có lỗi xảy ra",
        duration: 2000,
        position: "top",
        color: "danger",
      });
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  useIonViewWillEnter(() => {
    const loadDataFromStorage = async () => {
      const draftReceipt = await getItem("debt_draft");

      if (draftReceipt) {
        const { items, ...rest } = draftReceipt;

        items && setProductItems(items);
        if (isHasProperty(rest)) {
          setFormData((prev) => ({
            ...prev,
            ...rest,
            discountAmount: String(rest.discountAmount ?? "0"),
            vatAmount: String(rest.vatAmount ?? "0"),
          }));
        }
      }
    };

    loadDataFromStorage();
  }, []);

  useIonViewWillLeave(() => {
    removeItem("debt_draft");
  }, []);

  return (
    <IonPage>
      <IonHeader className="ion-no-border border-b border-gray-100">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/orders" />
          </IonButtons>
          <IonTitle>Tạo mới Phiếu Thu</IonTitle>
          <IonButtons slot="end">
            <IonButton fill="clear" size="default" onClick={() => {
              presentToast({
                message: "Vui lòng lưu phiếu trước khi in",
                duration: 2000,
                position: "top",
              });
            }}>
              <IonIcon icon={printOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="bg-gray-50 ion-padding">
        {/* Khách hàng section */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <div className="text-gray-900 font-medium text-base">{getDate(new Date()).format("DD/MM/YYYY")}</div>
          </div>

          {/* Khách hàng */}
          <div className="p-4">
            <h2 className="text-base font-semibold text-gray-800 mb-2">
              Khách hàng
            </h2>
            <div
              className={`ion-activatable receipt-debt-ripple-parent break-normal p-3 border rounded-lg flex items-center text-base ${selectedCustomerName ? "border-gray-400 text-gray-900 font-medium" : "border-gray-300 text-gray-500"}`}
              data-cy="create-select-customer" onClick={() => openModalSelectCustomer()}
            >
              <IonIcon icon={search} className="text-xl mr-2 text-gray-500" />
              {selectedCustomerName || "Chọn khách hàng"}
              <IonRippleEffect className="custom-ripple"></IonRippleEffect>
            </div>
            <ErrorMessage message={errors.customer} />
          </div>
        </div>

        {/* Danh sách sản phẩm */}

        <ProductList
          error={errors.productItems}
          productItems={productItems}
          onAddItem={(product) => {
            if (errors.productItems) {
              setErrors((prev) => ({
                ...prev,
                productItems: "",
              }));
            }

            setProductItems((prev) => {
              const existingItem = prev.find((item) => item.id === product.id);

              if (existingItem) {
                return prev.map((item) =>
                  item.id === product.id
                    ? {
                      ...item,
                      ...product,
                    }
                    : item
                );
              } else {
                return [{ ...product }, ...prev];
              }
            });
          }}
          onRemoveItem={(id) => {
            setProductItems((prev) => prev.filter((item) => item.id !== id));
          }}
        />

        <div className="bg-white rounded-lg shadow-sm p-4 mt-3 flex justify-between items-center">
          <div>
            <IonText className="text-base font-semibold text-gray-800">Tổng Tiền Phải Thu: </IonText>
            <p className="mt-1 text-xs text-gray-500">
              {formatCurrency(Math.max(0, totalAmount - parseCurrencyInput(formData.vatAmount)))} tiền hàng
              {parseCurrencyInput(formData.vatAmount) > 0 && ` + ${formatCurrency(parseCurrencyInput(formData.vatAmount))} VAT`}
            </p>
          </div>
          <IonText className="text-xl font-bold" color="danger">{formatCurrency(totalAmount)}</IonText>
        </div>

        <div className="bg-card rounded-lg shadow-sm mt-3">
          {/* Dự kiến thu */}
          <div className="p-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-800 mb-2">
              Dự kiến thu
            </h2>
            <div className="bg-gray-50 rounded-lg">
              <DatePicker
                value={formData.estimatedDate}
                presentation="date"
                onChange={(e) =>
                  handleFormChange("estimatedDate", e.detail.value)
                }
                attrs={{ id: "estimated-date" }}
                extraClassName="w-full flex items-center justify-start py-2.5 text-base"
              />
            </div>
          </div>

          {/* Ghi chú */}
          <div className="px-4 pt-4">
            <IonCheckbox
              checked={formData.isOrderRevenue}
              onIonChange={(event) =>
                handleFormChange("isOrderRevenue", event.detail.checked)
              }
              labelPlacement="end"
              justify="start"
              className="w-full"
              style={{ "--label-gap": "4px" }}
            >
              <span className="whitespace-normal text-sm font-medium leading-tight text-gray-800">
                Doanh thu của Đơn hàng
              </span>
            </IonCheckbox>
            <p className="mt-1 text-xs text-gray-500">
              Khoản thanh toán sẽ được xếp vào mục Đơn hàng trong Sổ Thu Chi.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 px-4 pt-4">
            <div>
              <label htmlFor="receipt-discount" className="mb-2 block text-sm font-semibold text-gray-800">Chiết khấu (VND)</label>
              <IonInput
                id="receipt-discount"
                inputMode="numeric"
                value={formData.discountAmount === "0" ? "" : formatCurrencyInput(formData.discountAmount)}
                onIonInput={(event) => handleFormChange("discountAmount", String(parseCurrencyInput(String(event.detail.value || ""))))}
                placeholder="Nhập chiết khấu"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base"
                aria-invalid={Boolean(errors.discountAmount)}
              />
              <ErrorMessage message={errors.discountAmount} />
            </div>
            <div>
              <label htmlFor="receipt-vat" className="mb-2 block text-sm font-semibold text-gray-800">VAT (VND)</label>
              <IonInput
                id="receipt-vat"
                inputMode="numeric"
                value={formData.vatAmount === "0" ? "" : formatCurrencyInput(formData.vatAmount)}
                onIonInput={(event) => handleFormChange("vatAmount", String(parseCurrencyInput(String(event.detail.value || ""))))}
                placeholder="Nhập VAT"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base"
              />
            </div>
          </div>

          {/* Ghi chú */}
          <div className="p-4">
            <h2 className="text-base font-semibold text-gray-800 mb-2">
              Ghi chú
            </h2>
            <IonTextarea
              name="note"
              value={formData.note}
              onIonInput={(e) => handleFormChange("note", e.target.value)}
              placeholder="Nhập ghi chú đơn hàng"
              rows={3}
              className="border border-gray-300 rounded-lg px-3 py-2 text-base"
            ></IonTextarea>
          </div>
        </div>
      </IonContent>

      <IonFooter className="bg-white ion-no-border border-t border-gray-100 p-4">
        <IonButton
          expand="block"
          size="default"
          data-cy="create-debt-confirm" onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <><IonSpinner name="crescent" slot="start" />Đang xử lý...</>
          ) : (
            <><IonIcon icon={checkmarkCircleOutline} slot="start" />Xác nhận tạo Phiếu Thu</>
          )}
        </IonButton>
      </IonFooter>
    </IonPage>
  );
};

export default ReceiptDebtCreate;

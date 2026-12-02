# Số lượng thập phân trên chứng từ

Nhập `0,1` hoặc `0.1` trong ô số lượng của đơn hàng, phiếu nhập, phiếu thu, trả/đổi hàng và kiểm kho. Chứng từ nhận tối đa ba chữ số thập phân. Kiểm kho cho phép nhập 0. Các dòng mua, bán, thu và trả cần số lượng dương.

## Phiếu nhập

- **Sản phẩm tặng/khuyến mãi** đặt giá nhập và tiền hàng của cả dòng về 0. Kho nhận số lượng của dòng khi hoàn tất phiếu. Giá vốn sản phẩm giữ nguyên.
- **Có hàng tặng kèm cùng sản phẩm** hiển thị ô **Số lượng tặng kèm**. Màn hình giữ giá nhập và chiết khấu của phần mua. Ví dụ nhập `1,5` L, tặng `0,1` L, giá `100.000` ₫/L, chiết khấu `21,667%` thì tiền hàng là `117.500` ₫ và kho nhận `1,6` L. Khi hoàn tất phiếu, giá vốn là `78.333` ₫/L.
- Các API phiếu nhập nhận `quantity` của dòng và `metadata.giftQuantity` tùy chọn. Dòng quà nguyên dòng dùng `metadata.isGift`. Số loại hàng đếm theo dòng, tổng số lượng tính cả quà tặng kèm.

## Phiếu thu

Mở chi tiết phiếu, chọn **Tùy chọn → Thêm đợt**. Khi trả hết hàng của đợt hôm nay, mục này vẫn xuất hiện để thêm lại sản phẩm cùng ngày theo giờ Việt Nam. Trang chỉnh sửa tải lại khi mở. Dòng trả hết ẩn khỏi danh sách sửa, còn lịch sử phiếu trả vẫn xem được ở chi tiết.

```mermaid
flowchart LR
  A[Thêm 0,1] --> B[Trả hết 0,1]
  B --> C[Ẩn dòng ở trang sửa]
  B --> D[Thêm đợt cùng ngày]
  D --> E[Số lượng tích lũy 0,2, đã trả 0,1, còn 0,1]
```

`PATCH /receipt-debt/:id/inventory/update` gửi số lượng tích lũy cùng `originalQuantity` của dòng. API dùng số lượng gốc để phát hiện thay đổi từ phiên khác trước khi cập nhật tồn kho.

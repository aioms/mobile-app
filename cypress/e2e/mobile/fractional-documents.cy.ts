import { loginMobile, openReturn, selectReason, submitReturn, type State } from "../../support/workflow";

const apiUrl = Cypress.env("fixtureApiUrl") || "http://127.0.0.1:4305/api/v1";
const productId = "00000000-0000-4000-8000-000000000101";
const supplierId = "00000000-0000-4000-8000-000000000011";
const productName = "Hàng gốc kiểm thử";
const item = { productId, productCode: 1001, productName, quantity: 1, costPrice: 100000 };

function createFixture(path: string, body: Record<string, unknown>) {
  return cy.request("POST", `${apiUrl}/auth/login`, {
    username: "test-admin", password: "test-only-password",
  }).then(({ body: auth }) => cy.request({
    method: "POST", url: `${apiUrl}${path}`, body,
    headers: { Authorization: `Bearer ${auth.data.token}` },
  })).then(({ body: result }) => {
    expect(result.success, JSON.stringify(result)).eq(true);
    return result.data.id as string;
  });
}

function selectFromModal(label: string) {
  cy.contains("ion-modal", label).within(() => {
    cy.contains(label).click();
    cy.contains("ion-button", "Xác nhận").click();
  });
}

function centerInContent(element: HTMLElement) {
  const content = element.closest("ion-content")!;
  return content.getScrollElement().then((scroll) => {
    scroll.scrollTop += element.getBoundingClientRect().top - scroll.getBoundingClientRect().top - scroll.clientHeight / 2;
  });
}

describe("Số lượng thập phân trên mobile", () => {
  beforeEach(() => {
    cy.viewport(390, 844);
    cy.task("seed", { scenario: "empty" });
    loginMobile();
  });

  it("lưu và tải lại tồn kho sản phẩm 1,5", () => {
    cy.visit(`/tabs/products/detail/${productId}`);
    cy.intercept("PUT", `**/api/v1/products/${productId}`).as("saveProduct");
    cy.contains("ion-label", "Tồn kho:").then(($label) => centerInContent($label[0]));
    cy.contains("ion-label", "Tồn kho:").parent().find("ion-button").click({ scrollBehavior: false });
    cy.get('ion-input[placeholder="Nhập số lượng tồn kho"] input').then(($input) => centerInContent($input[0]));
    cy.get('ion-input[placeholder="Nhập số lượng tồn kho"] input').clear({ scrollBehavior: false }).type("1,5", { scrollBehavior: false });
    cy.contains("ion-label", "Tồn kho:").parent().find("ion-button").last().click({ scrollBehavior: false });
    cy.wait("@saveProduct").then(({ request, response }) => {
      expect(request.body.inventory).eq(1.5);
      expect(response?.body.success).eq(true);
    });
    cy.reload();
    cy.contains("ion-label", "Tồn kho:").parent().parent().find("h1").should("have.text", "1.5");
  });

  it("tạo đơn hàng 0,1 và cập nhật tồn kho", () => {
    cy.visit("/tabs/orders/create");
    cy.get('[data-cy="create-select-product"]').scrollIntoView().click();
    selectFromModal(productName);
    cy.get('[data-cy="create-select-customer"]').scrollIntoView().click();
    selectFromModal("Khách kiểm thử");
    cy.get('input[aria-label="Số lượng sản phẩm"]').clear().type("0,1").blur();
    cy.intercept("POST", "**/api/v1/orders").as("saveOrder");
    cy.get('[data-cy="create-order-confirm"]').scrollIntoView().click();
    cy.contains("ion-modal ion-button", "Xác nhận").click();
    cy.wait("@saveOrder").then(({ request, response }) => {
      expect(request.body.items[0].quantity).eq(0.1);
      expect(response?.body.success).eq(true);
    });
    cy.task<State>("inspect").then((state) => expect(Number(state.products[0].inventory)).eq(19.9));
  });

  it("lưu số lượng trả hết, ẩn dòng ở màn sửa và thêm lại cùng ngày", () => {
    cy.visit("/tabs/debt/create");
    cy.get('[data-cy="create-select-customer"]').scrollIntoView().click();
    selectFromModal("Khách kiểm thử");
    cy.get('[data-cy="create-select-product"]').scrollIntoView().click();
    selectFromModal(productName);
    cy.get('input[aria-label="Số lượng sản phẩm"]').clear().type("0.1").blur();
    cy.intercept("POST", "**/api/v1/receipt-debt").as("createDebt");
    cy.get('[data-cy="create-debt-confirm"]').scrollIntoView().click();
    cy.wait("@createDebt").then(({ request, response }) => {
      expect(request.body.items[0].quantity).eq(0.1);
      expect(response?.body.success).eq(true);
      const id = response?.body.data.id as string;
      cy.location("pathname").should("not.equal", "/tabs/debt/create");
      openReturn("debt", id);
      cy.get('[data-cy="return-quantity"]').clear().type("0,1").blur();
      selectReason("Sản phẩm lỗi");
      submitReturn();
      cy.location("pathname").should("not.equal", "/tabs/receipt/return");
      cy.visit(`/tabs/debt/detail/${id}`);
      cy.get('[data-cy="source-actions"]').click();
      cy.contains(".action-sheet-button", "Chỉnh sửa").click();
      cy.contains(".ion-page:not(.ion-page-hidden) p", "Đã trả hết sản phẩm trong đợt này.")
        .closest(".divide-y").should("not.contain", productName);

      cy.visit(`/tabs/debt/detail/${id}`);
      cy.get('[data-cy="source-actions"]').click();
      cy.contains(".action-sheet-button", "Thêm đợt").click();
      cy.contains("Tìm kiếm hàng hóa").scrollIntoView().click();
      selectFromModal(productName);
      cy.get('input[aria-label="Số lượng sản phẩm"]').clear().type("0,1").blur();
      cy.intercept("PATCH", `**/api/v1/receipt-debt/${id}/inventory/update`).as("readdDebt");
      cy.contains("ion-button", "Cập nhật Đợt Thu").click();
      cy.wait("@readdDebt").then(({ request: sent, response: received }) => {
        expect(sent.body.items[0].originalQuantity).eq(0.1);
        expect(sent.body.items[0].quantity).eq(0.2);
        expect(received?.body.success, JSON.stringify(received?.body)).eq(true);
      });
      cy.task<State>("inspect").then((state) => {
        expect(Number(state.products[0].inventory)).eq(19.9);
        expect(Number(state.debts[0].total_amount)).eq(10000);
      });
    });
  });

  it("giữ giá nhập, nhập phần tặng và cập nhật giá vốn sau chiết khấu", () => {
    createFixture("/receipt-imports", { supplier: supplierId, status: "processing", items: [item] }).then((id) => {
      cy.visit(`/tabs/receipt-import/detail/${id}`);
      cy.get('button[aria-label="Chỉnh sửa số lượng"]').click();
      cy.get('input[aria-label="Số lượng nhập"]').clear().type("1.5");
      cy.get('button[aria-label="Lưu số lượng"]').click();
      cy.contains("label", "Có hàng tặng kèm cùng sản phẩm").find("input").check();
      cy.contains("label", "Số lượng tặng kèm").find("input").clear().type("0,1");
      cy.get('input[aria-label="Chiết khấu (%)"]').clear().type("21,667");
      cy.get('input[aria-label="Giá nhập"]').should("have.value", "100.000");
      cy.contains("117.500").should("be.visible");
      cy.intercept("PUT", `**/api/v1/receipt-imports/${id}`).as("completeImport");
      cy.contains("ion-button", "Hoàn thành").click();
      cy.wait("@completeImport").then(({ request, response }) => {
        expect(request.body.items[0].quantity).eq(1.5);
        expect(request.body.items[0].metadata.giftQuantity).eq(0.1);
        expect(request.body.items[0].discount).eq(21.667);
        expect(response?.body.success).eq(true);
      });
      cy.task<State>("inspect").then((state) => {
        expect(Number(state.products[0].inventory)).eq(21.6);
        expect(Number(state.products[0].cost_price)).eq(78333);
      });
    });
  });

  it("lưu và tải lại số đếm thực tế 1,5 khi kiểm kho", () => {
    createFixture("/receipt-check", {
      periodic: "daily", checker: "00000000-0000-4000-8000-000000000001", date: new Date().toISOString(),
      items: [{ ...item, inventory: 20, actualInventory: 20 }],
    }).then((id) => {
      cy.visit(`/tabs/receipt-check/detail/${id}`);
      cy.intercept("PATCH", `**/api/v1/receipt-check/${id}/receipt-items/*`).as("countStock");
      cy.contains("[title]", productName).closest("tr").find("td").eq(2).find("div").click();
      cy.get('input[aria-label="Tồn kho thực tế"]').clear().type("1,5").blur();
      cy.wait("@countStock").then(({ request, response }) => {
        expect(request.query.quantity).eq("1.5");
        expect(response?.body.success).eq(true);
      });
      cy.reload();
      cy.contains("[title]", productName).closest("tr").find("td").eq(2).should("contain", "1.5");
    });
  });
});

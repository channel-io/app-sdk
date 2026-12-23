import { describe, expect, it } from "vitest";
import { CommerceGetOrdersOutputSchema } from "../../extensions/commerce.js";

const item = {
  id: "i1",
  name: "Classic Tee",
  amount: 29000,
  quantity: 2,
  state: "shipping",
};

function parseItem(extra: Record<string, unknown>) {
  const result = CommerceGetOrdersOutputSchema.parse({
    orders: [
      {
        id: "o1",
        title: "#1042",
        orderedAt: 1788400000000,
        items: [{ ...item, ...extra }],
        payment: { state: "paid", currency: "KRW", totalAmount: 48000, discountAmount: 10000 },
      },
    ],
  });
  return result.orders?.[0]?.items?.[0];
}

describe("commerce getOrders item discountAmount", () => {
  it("keeps the line discount", () => {
    expect(parseItem({ discountAmount: 10000 })?.discountAmount).toBe(10000);
  });

  it("keeps a confirmed zero discount", () => {
    const parsed = parseItem({ discountAmount: 0 });
    expect(parsed).toHaveProperty("discountAmount", 0);
  });

  it("keeps items without a known discount valid", () => {
    expect(parseItem({})).not.toHaveProperty("discountAmount");
  });
});

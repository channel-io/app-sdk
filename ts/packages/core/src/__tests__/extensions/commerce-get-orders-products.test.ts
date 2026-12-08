import { describe, expect, it } from "vitest";
import { CommerceGetOrdersOutputSchema } from "../../extensions/commerce.js";

describe("commerce getOrders products", () => {
  it("carries catalog products that join to order items", () => {
    const result = CommerceGetOrdersOutputSchema.parse({
      orders: [
        {
          id: "o1",
          title: "#1042",
          orderedAt: 1788400000000,
          items: [
            {
              id: "i1",
              name: "Classic Tee",
              amount: 2900,
              quantity: 1,
              state: "shipping",
              productId: "p1",
              variantId: "v1",
            },
          ],
          payment: { state: "paid", currency: "JPY", totalAmount: 2900 },
        },
      ],
      products: [
        {
          id: "p1",
          name: "Classic Tee",
          vendor: "Channel Apparel",
          productType: "Shirts",
          tags: ["ss26"],
          variants: [{ id: "v1", price: 2900, sku: "TEE-BLK-M" }],
        },
      ],
    });
    const item = result.orders?.[0]?.items?.[0];
    const product = result.products?.find((p) => p.id === item?.productId);
    expect(product?.tags).toEqual(["ss26"]);
    expect(product?.variants?.find((v) => v.id === item?.variantId)?.sku).toBe("TEE-BLK-M");
  });

  it("keeps outputs without products valid", () => {
    const result = CommerceGetOrdersOutputSchema.parse({ orders: [] });
    expect(result).not.toHaveProperty("products");
  });
});

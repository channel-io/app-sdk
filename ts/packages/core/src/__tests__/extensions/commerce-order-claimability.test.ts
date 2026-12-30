import { describe, expect, it } from "vitest";
import {
  CommerceGetAppConfigsOutputSchema,
  CommerceGetOrdersOutputSchema,
} from "../../extensions/commerce.js";

const order = {
  id: "o1",
  title: "#1042",
  orderedAt: 1788400000000,
  items: [{ id: "i1", name: "Classic Tee", amount: 2900, quantity: 1, state: "paid" }],
  payment: { state: "pending", currency: "KRW", totalAmount: 2900 },
};

describe("commerce order claimability", () => {
  it("keeps an explicit partialCancelable false with its reason", () => {
    const claimability = { partialCancelable: false, nonPartialCancelableReason: "Unpaid order" };
    const result = CommerceGetOrdersOutputSchema.parse({ orders: [{ ...order, claimability }] });
    expect(result.orders?.[0]?.claimability).toEqual(claimability);
  });

  it("keeps orders without claimability valid and unchanged", () => {
    const result = CommerceGetOrdersOutputSchema.parse({ orders: [order] });
    expect(result.orders?.[0]).toEqual(order);
  });
});

describe("commerce allowedValues descriptionRequired", () => {
  const output = (etc: Record<string, unknown>) => ({
    appCapabilities: {
      requestCancelOrderOptions: {
        fieldConfigs: {
          "reason.type": {
            type: "enum",
            allowedValues: [{ value: "change_mind", label: "Changed mind" }, etc],
          },
        },
      },
    },
  });
  const allowedValues = (input: unknown) => {
    const config =
      CommerceGetAppConfigsOutputSchema.parse(input).appCapabilities?.requestCancelOrderOptions
        ?.fieldConfigs?.["reason.type"];
    return config?.type === "enum" ? config.allowedValues : undefined;
  };

  it("keeps descriptionRequired on the value that needs a description", () => {
    const values = allowedValues(
      output({ value: "etc", label: "Other", descriptionRequired: true })
    );
    expect(values?.[1]).toEqual({ value: "etc", label: "Other", descriptionRequired: true });
    expect(values?.[0]).not.toHaveProperty("descriptionRequired");
  });

  it("keeps values without descriptionRequired valid", () => {
    const values = allowedValues(output({ value: "etc", label: "Other" }));
    expect(values?.[1]).toEqual({ value: "etc", label: "Other" });
  });

  it("rejects a non-boolean descriptionRequired", () => {
    const parsed = CommerceGetAppConfigsOutputSchema.safeParse(
      output({ value: "etc", label: "Other", descriptionRequired: "yes" })
    );
    expect(parsed.success).toBe(false);
  });
});

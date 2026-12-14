import { describe, expect, it } from "vitest";
import {
  CommerceCreateOrderInputSchema,
  CommerceCreateOrderOutputSchema,
  CommerceCreateOrderPaymentMethod,
} from "../../extensions/commerce.js";

const validInput = {
  items: [{ productId: "p1", quantity: 1 }],
  orderer: { name: "buyer", phone: "01000000000" },
  receiver: { name: "receiver", phone: "01000000000", zipcode: "06236", address1: "street" },
  payment: { method: CommerceCreateOrderPaymentMethod.bankTransfer },
};

describe("commerce createOrder schemas", () => {
  it("accepts the required input and rejects missing required fields or zero quantity", () => {
    expect(CommerceCreateOrderInputSchema.parse(validInput)).toMatchObject(validInput);
    expect(() => CommerceCreateOrderInputSchema.parse({ ...validInput, items: [] })).toThrow();
    expect(() =>
      CommerceCreateOrderInputSchema.parse({ ...validInput, payment: { depositorName: "buyer" } })
    ).toThrow();
    expect(() =>
      CommerceCreateOrderInputSchema.parse({
        ...validInput,
        items: [{ productId: "p1", quantity: 0 }],
      })
    ).toThrow();
    expect(() =>
      CommerceCreateOrderInputSchema.parse({
        ...validInput,
        orderer: { name: "", phone: "01000000000" },
        receiver: { ...validInput.receiver, zipcode: "" },
      })
    ).toThrow();
  });

  it("keeps output with an unknown reasonCode or only a result envelope", () => {
    expect(
      CommerceCreateOrderOutputSchema.parse({
        result: { success: false },
        reasonCode: "NEW_BUILDER_REASON",
        retryable: false,
      }).reasonCode
    ).toBe("NEW_BUILDER_REASON");
    expect(CommerceCreateOrderOutputSchema.parse({ result: { success: true } })).toEqual({
      result: { success: true },
    });
  });
});

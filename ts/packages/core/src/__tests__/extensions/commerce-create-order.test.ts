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
  it("accepts the required input", () => {
    expect(CommerceCreateOrderInputSchema.parse(validInput)).toMatchObject(validInput);
    expect(() => CommerceCreateOrderInputSchema.parse({ ...validInput, items: [] })).toThrow();
  });

  it("limits quantity to the int32 range of the proto field", () => {
    const withQuantity = (quantity: number) => ({
      ...validInput,
      items: [{ productId: "p1", quantity }],
    });
    expect(CommerceCreateOrderInputSchema.parse(withQuantity(2147483647)).items[0]?.quantity).toBe(
      2147483647
    );
    expect(() => CommerceCreateOrderInputSchema.parse(withQuantity(2147483648))).toThrow();
  });

  it.each([
    ["items", "productId", ""],
    ["items", "quantity", 0],
    ["receiver", "zipcode", ""],
    ["receiver", "address1", ""],
    ["payment", "method", ""],
  ] as const)("rejects an empty %s.%s", (group, key, value) => {
    const input = structuredClone(validInput) as Record<string, unknown>;
    const target = group === "items" ? (input.items as object[])[0] : input[group];
    Object.assign(target as object, { [key]: value });
    expect(() => CommerceCreateOrderInputSchema.parse(input)).toThrow();
  });

  it.each([undefined, {}, { name: "", phone: "01000000000" }, { name: "buyer", phone: "" }])(
    "leaves a blank orderer %j to the app",
    (orderer) => {
      expect(CommerceCreateOrderInputSchema.parse({ ...validInput, orderer }).orderer).toEqual(
        orderer
      );
    }
  );

  it.each([{}, { name: "" }, { phone: "" }])(
    "leaves a blank receiver name or phone %j to the app",
    (contact) => {
      const receiver = { ...contact, zipcode: "06236", address1: "street" };
      expect(CommerceCreateOrderInputSchema.parse({ ...validInput, receiver }).receiver).toEqual(
        receiver
      );
    }
  );

  it("requires a receiver", () => {
    expect(() =>
      CommerceCreateOrderInputSchema.parse({ ...validInput, receiver: undefined })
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

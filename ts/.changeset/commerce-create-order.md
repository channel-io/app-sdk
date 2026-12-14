---
"@channel.io/app-sdk-core": minor
---

Add `extension.commerce.order.createOrder` to the commerce extension so an app can create a new
unpaid order — today a bank-transfer guest order — through the same contract as the other order
functions. The input carries `items` (`productId` and `variantId` as returned by `getProducts`,
`quantity` of at least 1), `orderer`, `receiver`, an optional `shippingMessage`, `payment`
(`method` plus an optional `depositorName`), and optional `identifier`, `idempotencyKey`, and
`confirmationToken` (at most 128 characters each). The output keeps the shared
`result: { success, errorMessage }` envelope and adds `reasonCode`, `retryable`, `duplicate`, the
created `order` (`id`, plus optional `payment`, `bankAccount`, `depositorName`, `depositGuide`),
the confirmation fields `requiresConfirmation`, `confirmationToken`, `confirmationExpiresAt`
(RFC 3339), and `summaryText`, and `retryAfterSeconds` and `idempotencyKey`.

`reasonCode` and `payment.method` are open strings rather than enums: an output that fails
validation after the order was placed would look like a failure and invite a duplicate order, and a
new payment method should only need a capability change. The shared reason codes and the standard
method value are exported as `CommerceCreateOrderReasonCode` and `CommercePaymentMethod`. Callers
decide on retry from `retryable` alone; `AMBIGUOUS` means the order may exist and is never
retryable, and `requiresConfirmation: true` is a pending confirmation, not a failure.
`retryable` and `duplicate` are optional in the schema, and the Go builder fills them with `false`
when a handler leaves them unset. The Go builder also rejects structural input errors with
`invalidParams` before the handler runs.

`CommerceAppCapabilities` gains `createOrderOptions`: accepted payment methods are the enum
`allowedValues` of `fieldConfigs["payment.method"]` (standard values in `value`, the builder's own
name in `label`), an app that requires confirmation lists `confirmationToken` in `optional`, and a
limit on products per order is described in `fieldConfigs["items"].description`.

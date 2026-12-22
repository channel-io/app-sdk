---
"@channel.io/app-sdk-core": minor
---

Add `extension.commerce.order.createOrder` to the commerce extension so an app can create a new
unpaid order — today a bank-transfer guest order — through the same contract as the other order
functions. The input carries `items` (`productId` and `variantId` as returned by `getProducts`,
`quantity` from 1 to the int32 maximum), an optional `orderer`, `receiver`, an optional
`shippingMessage`, `payment` (`method` plus an optional `depositorName`), and optional `identifier`,
`idempotencyKey`, and `confirmationToken` (at most 128 characters each). The output keeps the shared
`result: { success, errorMessage }` envelope and adds `reasonCode`, `retryable`, `duplicate`, the
created `order` (`id`, plus optional `payment`, `bankAccount`, `depositorName`, `depositGuide`), the
confirmation fields `requiresConfirmation`, `confirmationToken`, `confirmationExpiresAt` (RFC 3339),
and `summaryText`, and `retryAfterSeconds` and `idempotencyKey`. `order.payment.methods` carries the
standard values advertised in `createOrderOptions`, not the mall's own names that `getOrders`
returns.

`reasonCode` and `payment.method` are open strings rather than enums: an output that fails
validation after the order was placed would look like a failure and invite a duplicate order, and a
new payment method should only need a capability change. The shared reason codes, what a caller does
for each, and the idempotency and timeout rules are in the commerce extension guide; the codes and
the standard method value are exported as `CommerceCreateOrderReasonCode` and
`CommerceCreateOrderPaymentMethod`. Confirmation is decided per call: `requiresConfirmation: true`
is a pending confirmation, not a failure, and `AMBIGUOUS` means the order may exist and is never
retryable. `IN_PROGRESS` is not retryable either: callers ask again later only with the same key
(the same token in the confirmation step) and treat an `IN_PROGRESS` that keeps coming back like
`AMBIGUOUS`. Apps create each record atomically and only when none exists, the key (or token) record
before the content record, and answer an in-progress record whose lock has expired with `AMBIGUOUS`.
A call blocked by a content record leaves the same `IN_PROGRESS`, `AMBIGUOUS`, or `DUPLICATE_ORDER`
answer under its own key (its token in the confirmation step) until that record ends. Apps keep
idempotency records for at least 24 hours per key, 24 hours and past the token's expiry per
confirmation token, and 10 minutes per content regardless of the key. `duplicate` is `true` both for
a replay of the same key or token, which returns the original `order`, and when the same content
already produced an order, which is answered as `DUPLICATE_ORDER` (`success: false`,
`retryable: false`) without the original `order`; callers do not call again after it. The content
record may treat calls that differ only in `orderer.name`, `receiver.name`, `shippingMessage`, or
`payment.depositorName` as the same content, so a call resent with a corrected name does not become
a second order; these fields still count, when sent, in comparing calls with the same key or token.
On a call that needs confirmation the token takes the place of the key: no record is created under
the key, which is returned in the output whoever the caller is. The token is bound to the caller and
conversation it was issued to, compared on every call in the confirmation step, the first submission
included; a call from any other does not order and gets `CONFIRMATION_INVALID` without the original
`order`.

`orderer` and its `name` and `phone` are optional: the app fills blank fields from the calling
customer's profile when `caller.type` is `user`, or from a member lookup when it is `manager` and
`identifier` is a member ID; it does not fill the orderer for any other caller. It answers
`INVALID_REQUEST` when one is still blank, or `UNREACHABLE` when the lookup itself fails. In
`receiver`, only `zipcode` and `address1` are required: a blank `name` or `phone` is filled from the
orderer. The token is bound to the filled values and the content record compares them. Blank fields
take the values bound to the token in the confirmation step, and are neither filled nor compared
when the same key comes back. An app may also list `createOrder` under `userAuthorization`; once a
channel turns that on, ALF Task calls made for a customer must send `identifier`.

`retryable` and `duplicate` are optional in the schema. The Go builder fills them with `false` when
a handler leaves them unset (`duplicate: true` for `DUPLICATE_ORDER`), forces `retryable: false` on
`AMBIGUOUS` and `IN_PROGRESS`, and rejects structural input errors with `invalidParams` before the
handler runs. A TypeScript app has none of these defaults, so its handler sets `retryable` and
`duplicate` itself.

`CommerceAppCapabilities` gains `createOrderOptions`: accepted payment methods are the enum
`allowedValues` of `fieldConfigs["payment.method"]` (standard values in `value`, the mall's own name
in `label`), the conditions under which confirmation is required are described in
`fieldConfigs["confirmationToken"].description`, and a limit on `items` entries is described in
`fieldConfigs["items"].description`.

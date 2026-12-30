# Commerce Extension

The Commerce extension registers commerce order lookups, claim actions, order creation, and product catalog reads through a helper. The read model is the `id`-based `CommerceOrder` (with `CommerceOrderItem`), and actions wrap their result in an `ActionResult`.

## Go

```go
app := appsdk.New(appsdk.Options{AppID: appID})
err := app.Use(commerce.Extension().
  GetAppConfigs(handler.GetAppConfigs).
  GetOrders(handler.GetOrders).
  RequestCancelOrder(handler.RequestCancelOrder).
  RequestReturnOrder(handler.RequestReturnOrder).
  AcceptReturnOrder(handler.AcceptReturnOrder).
  RequestExchangeOrder(handler.RequestExchangeOrder).
  GetExchangeableItems(handler.GetExchangeableItems).
  ChangeShippingAddress(handler.ChangeShippingAddress).
  CreateOrder(handler.CreateOrder).
  GetProducts(handler.GetProducts),
)
```

Supported methods:

- `extension.commerce.core.getAppConfigs`
- `extension.commerce.order.getOrders`
- `extension.commerce.order.requestCancelOrder`
- `extension.commerce.order.requestReturnOrder`
- `extension.commerce.order.acceptReturnOrder`
- `extension.commerce.order.requestExchangeOrder`
- `extension.commerce.order.getExchangeableItems`
- `extension.commerce.order.changeShippingAddress`
- `extension.commerce.order.createOrder`
- `extension.commerce.product.getProducts`
- `extension.commerce.product.searchProduct`

Reuse the SDK-exported value types for addresses, payments, fulfillment, and claims.

`createOrder` creates a new unpaid order — today a bank-transfer guest order. Advertise it through
`createOrderOptions`: input field names go in `required`/`optional`, and the payment methods you
accept are the enum `allowedValues` of `fieldConfigs["payment.method"]`. Each `value` is a standard
value (`bankTransfer`); the mall's own name for the method goes only in `label`. State a limit on the
number of `items` entries — distinct product or variant lines — as the freeform `description` of
`fieldConfigs["items"]`. Listing `confirmationToken` in `optional` only says the app accepts the
field; describe when confirmation is required (for example, on calls made on a customer's behalf) in
the freeform `description` of `fieldConfigs["confirmationToken"]`.

Confirmation is decided per call, not per app. On a call that needs it, the first call does not order
and returns `requiresConfirmation: true`, `reasonCode` `CONFIRMATION_REQUIRED`, `retryable: false`,
`confirmationToken` (at most 128 characters), `confirmationExpiresAt` (RFC 3339), and `summaryText`.
That is not a failure even though `result.success` is `false`. Callers read `requiresConfirmation`
from the response rather than the capabilities, and before `retryable`; once the customer agrees, they
send the same input with the token — that call is not a retry. Issue and pass tokens and keys as ASCII,
because languages count the 128 characters differently.

`orderer` and its `name` and `phone` are optional. The app uses each value it receives and fills
only the blank ones: absent, empty, or whitespace only. What it fills them from depends on
`caller.type`. For `user`, it reads the profile of the customer in the call context
(`context.user`). For `manager`, it looks up the member when `identifier` is a member ID
(`membership`). For any other caller, such as `system` or `app`, it does not fill the orderer. Do
not treat every caller that is not `user` as a `manager`: a call with no verified customer could
then order with the name and phone of whichever member the input names. The app never looks up a
customer profile by an ID written in the input. If the name or phone is still blank, the app does
not order: it returns `INVALID_REQUEST` and names the missing field (`orderer.name`,
`orderer.phone`) in `result.errorMessage`. When the profile or member lookup itself fails, the app
does not treat the field as blank: it returns `UNREACHABLE` with `retryable: true`.

`receiver` and its `zipcode` and `address1` are required; its `name` and `phone` are optional. The
app fills `orderer` first, then fills a blank receiver name or phone from the orderer. A blank
`payment.depositorName` means the orderer name after filling. The filled orderer and receiver appear
in `summaryText`, and the token is bound to them. In the confirmation step, blank fields in either
one are not filled again but take the values bound to the token, and a different value gets
`CONFIRMATION_INVALID`.

When the app lists `createOrder` among the Functions protected by `userAuthorization` (paths
`identifier.type` and `identifier.value`) and the channel turns that protection on, both fields are
required on ALF Task calls made for a customer. The call is rejected before it reaches the app: with
`-32602` when they are missing or invalid, and with `-32801` when the customer is not verified. For
a member ID, send `membership` as `identifier.type` as usual; AppStore checks it the same way as
`memberId` in the guide below. `identifier` stays optional in the standard input. See the
[`userAuthorization` guide](user-authorization.md).

The Go builder rejects structural input errors — no items, an empty `items[].productId`, a quantity
below 1 or above the int32 maximum, a missing `receiver.zipcode`, `receiver.address1`, or
`payment.method`, or a key or token over 128 characters — with `invalidParams` before your handler
runs; a TypeScript server rejects the same input as a schema validation error. Unknown fields are
dropped without an error. Mall limits (number of `items` entries, field length) and unsupported
combinations are the app's: check them in the first step, before any token is issued, and reject the
whole request with `success: false`, `INVALID_REQUEST`, and `retryable: false`. Never truncate a
value or order only some of the items.

`order.id` is the same value as `orders[].id` from `getOrders` and the `orderId` of the order mutation
functions. `order.payment.methods` holds the standard values advertised in `createOrderOptions`
(`bankTransfer`), not the mall's own names that `getOrders` returns. When the amount cannot be read,
omit `order.payment` rather than invent one; when any field of the bank account cannot be read, omit
`order.bankAccount` entirely.

The app owns idempotency, scoped to one channel (app installation). When it starts submitting to the
mall — after the key and token checks pass — the app creates records under the key (the token in the
confirmation step) and under the content regardless of the key, where content is the input minus
`idempotencyKey` and `confirmationToken`, compared after blank `orderer` and `receiver` fields are
filled. It creates each record atomically and only when none exists, the key record (the token
record in the confirmation step) before the content record; when one exists, it answers from that
record. A record only answers with a state in which an order exists or may exist: in progress →
`IN_PROGRESS`, unknown outcome → `AMBIGUOUS`, order created → a replay, or `DUPLICATE_ORDER` for the
same content under another key or token. An in-progress record whose lock has expired (the app
crashed while submitting, for example) counts as an unknown outcome and answers `AMBIGUOUS`; the app
sets that lock longer than its own timeout for the mall call. A call answered `IN_PROGRESS`,
`AMBIGUOUS`, or `DUPLICATE_ORDER` because of a content record also leaves that answer under its own
key (its token in the confirmation step), and the answer stays until its own key record (token
record in the confirmation step) ends whatever the original call's outcome, so the call may go to a
person without an order. The app looks records up before checking whether a token has expired or is
invalid. If an attempt fails for certain before anything reaches the mall, the app deletes only the
records that call created, so the next call is judged from scratch, token expiry included; an answer
given because a record blocked the call (`IN_PROGRESS`, `AMBIGUOUS`, `DUPLICATE_ORDER`) is not such
a failure. No other failure overwrites an in-progress, unknown-outcome, or created record. Records
last at least 24 hours for a key, at least 24 hours and past the token's expiry for a token, and at
least 10 minutes for content; in-progress and unknown-outcome records block for that whole time,
however soon the in-progress lock expires.

On a call that needs confirmation, the token takes the place of the key: the app creates no record
under `idempotencyKey`, and returns the key from the input in its response, whoever the caller is.
The token is bound to whom it was issued to — the caller and the conversation — and the token record
keeps them too. On every call in the confirmation step, including the first submission when no
record exists yet, the app compares them with the current call before it uses the values bound to
the token or answers from the record. When they differ, it does not order and returns
`CONFIRMATION_INVALID` without the original `order`.

The app looks up the key record before it fills `orderer` and `receiver`. When a call comes back
with the same key, its blank fields are neither filled nor compared, so a call that asks again with
the same input gets the original answer even if the profile has changed or can no longer be read.

For the content record, which is independent of the key, the app may treat calls that differ only in
`orderer.name`, `receiver.name`, `shippingMessage`, or `payment.depositorName` as the same content.
This is allowed, not required: it keeps a call resent with a corrected name from becoming a second
order, and when an order already exists the answer is `DUPLICATE_ORDER`. When comparing content under
the same key or the same token, these fields still count when they carry a value.

Only a call with the same key or the same token as a created order gets a replay: `success: true`,
`duplicate: true`, and the original `order`. A call with another key or token whose content matches
an existing order gets `DUPLICATE_ORDER` with `success: false`, `duplicate: true`,
`retryable: false`, and no `order`, so that order's bank account and amount do not reach another
conversation. So `duplicate: true` means a replay for the same key or token, or, for the same
content regardless of the key, that the order already exists. The same key with different content
returns `IDEMPOTENCY_KEY_REUSED`, and the same token with different content returns
`CONFIRMATION_INVALID` from the record lookup; both are `retryable: false`. `IN_PROGRESS` is
`retryable: false` too: the caller does not retry automatically.

When the mall creates the order, the app returns `success: true` and the `order`. Once the app has
submitted the order, a failure or timeout is not returned as an error: the app returns `AMBIGUOUS`
output with `retryable: false`, including when the order id cannot be read. An input rejection
before the handler (`invalidParams` from the Go builder, a schema validation error from a TypeScript
server) means no order was attempted: fix the input and call again, as with `INVALID_REQUEST`. The
same goes for an identity check that rejects the call before it reaches the app (`-32602`,
`-32801`): fix the input or finish verification, then call again. When such a rejection answers a
question asked after `IN_PROGRESS` or a timeout, the outcome of the earlier call is still unknown.
Callers treat any other error response or a timeout from `createOrder` like `AMBIGUOUS`, and read a
missing `retryable` field as `false`. After `IN_PROGRESS` or a timeout, ask again later only with
the same key (the same token in the confirmation step); the answer is a replay, `IN_PROGRESS`,
`AMBIGUOUS`, or `DUPLICATE_ORDER` while the record lasts, and a fresh judgment if the first attempt
failed before reaching the mall. Without a key or token, do not ask again: check the mall admin, as
with `AMBIGUOUS`. A `CONFIRMATION_EXPIRED` or `CONFIRMATION_INVALID` answer to such a question, or
an `IN_PROGRESS` that keeps coming back after a few tries, is treated like `AMBIGUOUS`. The Go
builder emits `retryable` and `duplicate` as `false` when the handler leaves them unset
(`duplicate: true` for `DUPLICATE_ORDER`) and forces `retryable: false` on `AMBIGUOUS` and
`IN_PROGRESS`; a TypeScript app has none of these defaults, so its handler sets the fields itself.

`reasonCode` is an open string from one shared list; put mall-specific detail in
`result.errorMessage`. What the caller does for each group:

- Caller and setup (`CALLER_NOT_ALLOWED`, `FEATURE_DISABLED`, `NOT_CONNECTED`, `NOT_CONFIGURED`):
  hand over to a person; calling again does not help.
- Input (`INVALID_REQUEST`): fix the input and call again.
- Confirmation: `CONFIRMATION_REQUIRED` — send the token after the customer agrees;
  `CONFIRMATION_INVALID`, `CONFIRMATION_EXPIRED` — start over without a token, unless they answer a
  question asked after `IN_PROGRESS` or a timeout (see above).
- Wait and call again (`RATE_LIMITED`, `CONFIRMATION_TOO_EARLY`, `RATE_LIMIT_UNAVAILABLE`,
  `CONFIRMATION_UNAVAILABLE`): the app sets `retryable: true` and `retryAfterSeconds`. Wait
  `retryAfterSeconds` (a short while when it is absent or 0) and call again with the same input —
  the same token in the confirmation step; hand over to a person when `retryable` is `false` or the
  same code comes back after a few tries. A TypeScript server turns a `retryAfterSeconds` that is
  not an integer from 0 to the int32 maximum into an internal error.
- Product (`INVALID_PRODUCT`, `OPTION_REQUIRED`, `INVALID_VARIANT`, `OPTION_UNSUPPORTED`,
  `OUT_OF_STOCK`, `AMOUNT_MISMATCH`): choose the product or variant again.
- Duplicate: `DUPLICATE_ORDER` — do not call again; hand over to a person or check the order in the
  mall admin. `IN_PROGRESS`, `IDEMPOTENCY_KEY_REUSED` — as described above.
- Transient (`UNREACHABLE`, `UNEXPECTED_RESPONSE`): call again only when `retryable` is `true`.
- Unknown outcome (`AMBIGUOUS`): do not call again, with the same key or a new one; check the order
  in the mall admin.

`getOrders` may also return `products`, the catalog products that its orders' items refer to, in
the same `CommerceProduct` shape as `getProducts`. Join `products[].id` to `orders[].items[].productId`
and `products[].variants[].id` to `items[].variantId`. Include each product once. The field is
optional: omit it when the app cannot read products together with orders.

Each order item may carry `discountAmount`, the line's total discount: the amount taken off
`amount` × `quantity` for that line, not a per-unit value (`amount` is the pre-discount unit price).
Count only discounts that belong to the item, such as product discounts and item coupons. Leave out
order-level discounts such as membership grade, points, and store credit. The items' sum is usually at
most `payment.discountAmount`, but it can exceed it after a cancellation or return: the refund lowers the
order's discount while the item keeps its original value. Do not rely on it as an invariant. The item
value is already part of `payment.discountAmount`, so do not add the two. An app that can only send the
discounted unit price as `amount` omits `discountAmount`, so the discount is not taken off twice. Send `0`
when the item has no discount, and omit the field when the app cannot tell the item's discount.

An order may carry `claimability` for constraints that apply to the whole order. Set
`claimability.partialCancelable` to `false` when the order can only be canceled as a whole (for
example, an unpaid order whose mall cancels only when every item is requested), and put the reason
a manager sees in `nonPartialCancelableReason`. Leave `partialCancelable` unset when the app does
not judge it; an unset value and `false` mean different things. Per-item constraints stay in
`items[].claimability`.

An `allowedValues` entry in an action's `fieldConfigs` may set `descriptionRequired: true`. It means
that choosing this value makes the paired detail input required: for `reason.type`, that is
`reason.description`. Omit it for values whose detail input stays optional.

`getProducts` is a catalog read, not a search. Its `searchFilter` accepts `productId` (one id or
several), `state`, and `createdAt`; advertise the keys you accept as the enum `allowedValues` of
`getProductsOptions.fieldConfigs["searchFilter.key"]`, reject any other key, and do not accept
`name`. Each `allowedValues` entry pairs a filter key name (`value`) with the name a person sees when
picking it (`label`). `since` carries the previous `next` cursor, and the app applies a default
`limit` of 10 and caps it at 50.

A product's `state` is the closed set `active` / `inactive`: map a mall-specific state to one of the
two, or leave it unset when you cannot; any other value fails validation for the whole response, not
just the field. The product-level `price` may be absent when a mall prices only its variants — leave
it unset rather than emitting `0`, and read `variants[].price` instead. `currency` is the currency of
the mall connection; emit it together with `price`. `productCode` and `variants[].sku` carry the same
values as `items[].productCode` and `items[].sku` on an order. `sellerProductCode` is the code a
seller assigns to a product by hand, as opposed to the platform-assigned `productCode`; it is a
separate value from `variants[].sku`, not one the variants inherit, and stays unset on platforms that
have no product-level seller code. It is not defined as a common `searchFilter` key. As of this
version an order's `items[]` and `bundleItems[]` have no counterpart field. `variants[].sku` stays
the mall's item-level stock code — where the mall's SKU is itself what the merchant typed (Shopify),
emit it as is; where the mall keeps a separate seller-entered variant code next to its SKU (Cafe24
"custom variant code"), there is no slot for that value yet, so do not put it into `variants[].sku`.

`stockQuantity` is optional sellable inventory for the whole product. Emit an observed quantity only; omit unknown or unmanaged stock and provider sentinel values. Zero means sold out. It does not replace `variants[].stockQuantity` or authorize inventing a variant. Consumers may use positive product stock when variants are absent; when variants are supplied, their stock must also permit a sale. A product-level zero always prevents a sale.

`variants[].useInventory` tells whether the variant's inventory is managed. When it is `false` there is no quantity, so leave `variants[].stockQuantity` unset. `variants[].availableForSale` tells whether the variant can be sold right now, reflecting the variant's display and selling flags and the sold-out rules. It covers cases the quantity alone cannot, such as a variant that stays purchasable at zero stock because the mall does not mark it sold out. It is a variant-level value: product-level display and selling are carried by `state`, and an `inactive` product cannot be sold regardless of this value. Leave either field unset when unknown.

## TypeScript

Use `@Extension({ name: "commerce", systemVersion: "v1" })` and the canonical schemas exported by
`@channel.io/app-sdk-server`: `CommerceGetAppConfigsOutputSchema`,
`CommerceGetOrdersInputSchema`/`CommerceGetOrdersOutputSchema`, the action input schemas,
`CommerceResultSchema`, `CommerceCreateOrderInputSchema`/`CommerceCreateOrderOutputSchema` with the
`CommerceCreateOrderPaymentMethod` and `CommerceCreateOrderReasonCode` constants for order creation, and
`CommerceGetProductsInputSchema`/`CommerceGetProductsOutputSchema` for the product catalog. Use the
exact relative names listed above and add the class to the NestJS providers.

## Product search

`searchProduct` uses Cafe24's existing `searchProducts` wire contract. Inputs are optional
`query`, `size`, `searchFilter`, and `since`. An empty query lists products; `size` defaults to
20 and is capped at 100. The platform search path applies these limits in its search core;
apps that implement the function directly must apply the same defaults, size cap, and search-depth
limit in their handlers. Return `{ products: [...], next?: string }`, including
`products: []` for an empty page. Pass `next` back as the opaque `since` cursor. Search is bounded
to 200 results; list mode has no search-depth cap.

Search products use `amount`, `retailAmount`, and `variants[].quantity`, rather than the catalog's
`price` and `stockQuantity`. Exported types and schemas are `CommerceSearchProductInput`,
`CommerceSearchProductOutput`, and their `Schema` counterparts. In Go, register a handler with
`commerce.Extension().SearchProduct(handler)` and use `commerce.SearchProductInput` and
`commerce.SearchProductOutput`.

An app may implement this function directly. Platform Standard eligibility and a prepared product
index are managed separately by App Store; adding the SDK types does not enable indexing or
provide a fallback after an app handler fails.

## Authentication, reliability, and testing

- Read provider credentials from Config or OAuth context; never accept credentials from a WAM.
- Bind the requested shop/order to trusted Function context before using an app/channel token.
- Re-read provider order state before every mutation and return an explicit unsupported or failed
  `ActionResult` when the operation cannot be applied.
- Use an idempotency key for cancel, return, exchange, acceptance, address-change, and order-creation
  requests.
- Test lookup pagination, partial orders, already-completed claims, duplicate mutation delivery,
  provider timeout, permission denial, and unsupported capabilities.

See the [TypeScript Extension reference](../../../reference/typescript/EXTENSIONS.md) and
[Go Extension reference](../../../reference/go/EXTENSIONS.md).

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

The Go builder rejects structural input errors — no items, an empty `items[].productId`, a quantity
below 1, a missing orderer, receiver, or `payment.method` field, or a key or token over 128
characters — with `invalidParams` before your handler runs; a TypeScript server rejects the same input
as a schema validation error. Unknown fields are dropped without an error. Mall limits (number of
`items` entries, field length) and unsupported combinations are the app's: check them in the first
step, before any token is issued, and reject the whole request with `success: false`,
`INVALID_REQUEST`, and `retryable: false`. Never truncate a value or order only some of the items.

`order.id` is the same value as `orders[].id` from `getOrders` and the `orderId` of the order mutation
functions. `order.payment.methods` holds the standard values advertised in `createOrderOptions`
(`bankTransfer`), not the mall's own names that `getOrders` returns. When the amount cannot be read,
omit `order.payment` rather than invent one; when any field of the bank account cannot be read, omit
`order.bankAccount` entirely.

The app owns idempotency. A key is scoped to one channel (app installation) and holds for at least
24 hours; even without a key, the same content — the input minus `idempotencyKey` and
`confirmationToken` — does not create a new order for at least 10 minutes. In the confirmation step the
token is the unit of idempotency, so the app may ignore the key there. It keeps the record of every
token used to submit (in progress, unknown outcome, or final result) for at least 24 hours, and when
that token comes back it returns the record's result — the replay, `IN_PROGRESS`, `AMBIGUOUS`, or the
final failure — before checking whether the token has expired or is invalid. A replay — the same key,
or the same content regardless of the key, for an order already created — returns `success: true`,
`duplicate: true`, and the original `order`.

A request still in flight returns `IN_PROGRESS` with `retryable: false`: the caller does not retry
automatically, and asking again later with the same key (the same token in the confirmation step) and
content gets the original attempt's final response, a replay included, or `AMBIGUOUS` when its outcome
is unknown. The same key with different content returns `IDEMPOTENCY_KEY_REUSED` with
`retryable: false`, and a duplicate whose original order cannot be returned is `DUPLICATE_ORDER` with
`success: false`, `duplicate: true`, and `retryable: false`. When an earlier attempt has an unknown
outcome — its in-progress record outlived its deadline, it failed after submitting, or the app
crashed — the app answers the next call with the same key (or token) and content with `AMBIGUOUS` for at
least the key and content retention periods, however soon its in-progress lock expires. When an attempt
fails for certain before anything reaches the mall, the app closes its record as a final failure so the
next call can proceed.

Once the app has submitted the order to the mall it does not return an error: it returns `AMBIGUOUS`
output with `retryable: false`, including when the order id cannot be read. An input rejection before
the handler (`invalidParams` from the Go builder, a schema validation error from a TypeScript server)
means no order was attempted: fix the input and call again, as with `INVALID_REQUEST`. Callers treat any
other error response or a timeout from `createOrder` like `AMBIGUOUS`, and read a missing `retryable`
field as `false`. When asking again after `IN_PROGRESS` or a timeout returns `CONFIRMATION_EXPIRED` or
`CONFIRMATION_INVALID`, treat it like `AMBIGUOUS` and do not start over. The Go builder emits
`retryable` and `duplicate` as `false` when the handler leaves them unset (`duplicate: true` for
`DUPLICATE_ORDER`) and forces `retryable: false` on `AMBIGUOUS` and `IN_PROGRESS`; a TypeScript app has
none of these defaults, so its handler sets the fields itself.

`reasonCode` is an open string from one shared list; put mall-specific detail in
`result.errorMessage`. What the caller does for each group:

- Caller and setup (`CALLER_NOT_ALLOWED`, `FEATURE_DISABLED`, `NOT_CONNECTED`, `NOT_CONFIGURED`): hand
  over to a person; calling again does not help.
- Input (`INVALID_REQUEST`): fix the input and call again.
- Confirmation: `CONFIRMATION_REQUIRED` — send the token after the customer agrees;
  `CONFIRMATION_INVALID`, `CONFIRMATION_EXPIRED` — start over without a token, unless they came back
  after `IN_PROGRESS` or a timeout (see above); `CONFIRMATION_TOO_EARLY` — the app sets
  `retryable: true`; call again a little later with the same token.
- Rate limit: `RATE_LIMITED` — the app sets `retryable: true`; wait `retryAfterSeconds` (whole seconds;
  a TypeScript server turns a non-integer value into an internal error).
- Confirmation or rate-limit store outage (`CONFIRMATION_UNAVAILABLE`, `RATE_LIMIT_UNAVAILABLE`): follow
  `retryable`, waiting `retryAfterSeconds`, or a short while when it is absent or 0; hand over to a
  person when the same code comes back after a few tries or `retryable` is `false`.
- Product (`INVALID_PRODUCT`, `OPTION_REQUIRED`, `INVALID_VARIANT`, `OPTION_UNSUPPORTED`,
  `OUT_OF_STOCK`, `AMOUNT_MISMATCH`): choose the product or variant again.
- Duplicate (`DUPLICATE_ORDER`, `IN_PROGRESS`, `IDEMPOTENCY_KEY_REUSED`): as described above.
- Transient (`UNREACHABLE`, `UNEXPECTED_RESPONSE`): call again only when `retryable` is `true`.
- Unknown outcome (`AMBIGUOUS`): do not call again, with the same key or a new one; check the order in
  the mall admin.

`getOrders` may also return `products`, the catalog products that its orders' items refer to, in
the same `CommerceProduct` shape as `getProducts`. Join `products[].id` to `orders[].items[].productId`
and `products[].variants[].id` to `items[].variantId`. Include each product once. The field is
optional: omit it when the app cannot read products together with orders.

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

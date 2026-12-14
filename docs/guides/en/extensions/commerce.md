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
value (`bankTransfer`); the builder's own name for the method goes only in `label`. State a limit on
products per order as the freeform `description` of `fieldConfigs["items"]`. An app that needs the
customer's confirmation lists `confirmationToken` in `optional`: its first call does not order and
returns `reasonCode` `CONFIRMATION_REQUIRED` with `requiresConfirmation: true`, `confirmationToken`
(at most 128 characters), `confirmationExpiresAt` (RFC 3339), and `summaryText`. That is not a failure
even though `result.success` is `false`; once the customer agrees, the caller sends the same input
with the token.

The SDK rejects structural input errors — no items, a quantity below 1, a missing orderer, receiver,
or payment method field, or a key or token over 128 characters — with `invalidParams` before your
handler runs, and drops unknown fields without an error. Builder limits (product count, field length)
and unsupported combinations are the app's: check them in the first step, before any token is issued,
and reject the whole request with `success: false`, `INVALID_REQUEST`, and `retryable: false`. Never
truncate a value or order only some of the items.

`reasonCode` is an open string from one shared list: `CALLER_NOT_ALLOWED`, `FEATURE_DISABLED`,
`NOT_CONNECTED`, `NOT_CONFIGURED` (caller and setup), `INVALID_REQUEST` (input),
`CONFIRMATION_REQUIRED`, `CONFIRMATION_INVALID`, `CONFIRMATION_EXPIRED`, `CONFIRMATION_TOO_EARLY`,
`CONFIRMATION_UNAVAILABLE` (confirmation), `RATE_LIMITED` (with `retryAfterSeconds`),
`RATE_LIMIT_UNAVAILABLE`, `INVALID_PRODUCT`, `OPTION_REQUIRED`, `INVALID_VARIANT`,
`OPTION_UNSUPPORTED`, `OUT_OF_STOCK`, `AMOUNT_MISMATCH` (product), `DUPLICATE_ORDER`, `IN_PROGRESS`,
`IDEMPOTENCY_KEY_REUSED` (duplicate), `UNREACHABLE`, `UNEXPECTED_RESPONSE` (transient), and
`AMBIGUOUS`. Put builder-specific detail in `result.errorMessage`. Callers decide whether to retry from
`retryable` alone; the Go builder emits `retryable` and `duplicate` as `false` when the handler
leaves them unset. `AMBIGUOUS` means the order may exist, so it is `retryable: false` and the caller
checks the mall admin before trying again — return it whenever the order id cannot be read after
submitting. When the amount cannot be read, omit `order.payment` rather than invent one.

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
`CommercePaymentMethod` and `CommerceCreateOrderReasonCode` constants for order creation, and
`CommerceGetProductsInputSchema`/`CommerceGetProductsOutputSchema` for the product catalog. Use the exact relative names listed above and add the class to the NestJS
providers.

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
- Use an idempotency key for cancel, return, exchange, acceptance, and address-change requests.
- Test lookup pagination, partial orders, already-completed claims, duplicate mutation delivery,
  provider timeout, permission denial, and unsupported capabilities.

See the [TypeScript Extension reference](../../../reference/typescript/EXTENSIONS.md) and
[Go Extension reference](../../../reference/go/EXTENSIONS.md).

---
"@channel.io/app-sdk-core": minor
---

Add optional `products` to the commerce `getOrders` output. It carries the catalog products that the returned order items refer to, in the same `CommerceProduct` shape as `getProducts`, so a consumer can read product attributes such as `tags`, `vendor`, `productType`, and `variants[].sku` without a second call. Join `products[].id` to `orders[].items[].productId`. Apps that cannot read products with orders omit the field; existing outputs stay valid.

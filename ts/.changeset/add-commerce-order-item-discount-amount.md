---
"@channel.io/app-sdk-core": minor
---

Add optional `discountAmount` to the commerce `getOrders` order item. It is the line's total discount, the amount taken off `amount` × `quantity`, counting only discounts that belong to the item (product discounts, item coupons) and not order-level ones (membership grade, points, store credit). The items' sum is usually at most `payment.discountAmount` but can exceed it after a cancellation or return, so do not rely on it as an invariant. The item value is already part of `payment.discountAmount`, so do not add the two. Apps that can only send the discounted unit price as `amount` omit `discountAmount`. `0` means the item has no discount; apps that cannot tell the item's discount omit the field, and existing outputs stay valid.

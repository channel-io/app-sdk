---
"@channel.io/app-sdk-core": minor
---

Add optional `discountAmount` to the commerce `getOrders` order item. It is the line's total discount, the amount taken off `amount` × `quantity`, counting only discounts that belong to the item (product discounts, item coupons) and not order-level ones (membership grade, points, store credit), so the items' sum stays at or below `payment.discountAmount`. `0` means the item has no discount; apps that cannot tell the item's discount omit the field, and existing outputs stay valid.

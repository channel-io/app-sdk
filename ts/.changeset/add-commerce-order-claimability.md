---
"@channel.io/app-sdk-core": minor
---

Add two optional commerce fields for order-level cancel constraints. `CommerceOrder.claimability` carries `partialCancelable` and `nonPartialCancelableReason`: `false` means the order can only be canceled as a whole, and an unset value means the app does not judge it. Each `allowedValues` entry of a `fieldConfigs` enum may set `descriptionRequired`, which makes the paired detail input (such as `reason.description` for `reason.type`) required when that value is chosen. Existing outputs stay valid.

---
"@channel.io/app-sdk-core": minor
---

Support `includeConfigFields` on `app.uninstalled` hooks. An app lists up to 32 unique persisted field names of its single channel Config, and AppStore passes their values from just before deletion as `context.config`, so the app can clean up external resources created with the channel's credentials. Other hook types reject the field. Omitting it or registering `[]` keeps the current behavior. Roll out AppStore support before registering the field.

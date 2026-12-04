# Hook Extension

Use Hook for app, command, config, widget, or public webhook lifecycle events. Hook metadata points
to ordinary app Functions; it does not turn those handlers into new Extension Functions.

## Contract

`extension.hook.metadata.getHooks` is required. Supported types are `app.installed`,
`app.uninstalled`, `command.toggle`, `config.saved`, `config.deleted`, `widget.installed`,
`widget.uninstalled`, `webhook.received`, `oauth.connected`, `oauth.disconnected`,
`oauth.beforeAuthorization`, `oauth.afterAuthorization`,
`userChat.opened`, and `teamChat.messageCreated`.

Optional `oauth.beforeAuthorization` and `oauth.afterAuthorization` hooks use the
same registration. Both require `redirectOrigins` containing exact canonical
HTTPS origins (or `[]` for continue-only handlers). Use `OAuthFlowHookInputSchema`
for `{ flowId, resumeUrl, expiresAt }` and `OAuthFlowHookResultSchema` for the
strict union `{ type: "continue" } | { type: "redirect", url }`. The same system
hook runs again on authenticated resume and must recheck external state. Before
receives no provider token; after receives the newly saved token. OAuth remains
usable while after setup is pending. Only actual manager actions grant access or
consent; the system hook reads their durable completion receipt. See the
[Hook reference](../../../reference/typescript/extensions/hook.md#optional-oauth-flow-hooks)
and test repeated resume, invalid origins, and malformed result variants.

Widget hooks require a `targetId` matching the widget name. App, command, and Config hooks must not
set a target. A public webhook target is 1-64 URL-safe identifier characters. `executionScope`
defaults to `app`, where a 32-128 character high-entropy `endpointToken` is required. Manager scope
must omit the token because AppStore issues a URL bound to the installation, Channel, and manager.
The webhook object is invalid on every other hook type.
`teamChat.messageCreated` has no target metadata and carries every committed root or reply from a
public, non-archived TeamChat group with the full serialized Channel Message snapshot. Apps apply
their own eligibility rules and read the author from `personType` and `personId`, the thread
relationship from `rootMessageId`, and content from `plainText` and `blocks`; see the TypeScript
reference for the exact DTO.

## TypeScript

Use `@Extension({ name: "hook", systemVersion: "v1" })` and validate metadata with
`GetHooksOutputSchema`. Register each referenced handler as a standalone `@Func`. Public webhook
rules and payload fields are in the [TypeScript Hook reference](../../../reference/typescript/extensions/hook.md).
For manager scope, read the issued callback from `context.webhooks[targetId].url` in the manager's
connect Function and register it with the provider. The Hook definition itself remains app-level.

## Go

```go
err := app.Use(hook.Extension().GetHooks(handler.GetHooks))
appsdk.MustRegister(app, "example.hook.receive", handler.Receive)
```

## Authentication and reliability

- Verify all normal Function requests with the raw-body `x-signature` contract.
- For app-scoped `webhook.received`, use a public stable `targetId`, a high-entropy endpoint token,
  provider payload validation, replay protection, and token rotation.
- For manager scope, trust only the manager and Channel in signed Function context. Never use
  provider payload, headers, or query parameters to choose the execution identity.
- Return quickly and move slow work to a durable queue. Deduplicate delivery IDs and make install,
  delete, and provider-event handlers idempotent.
- Test malformed payloads, replay, partial failure, retry, binding revocation on uninstall, app-level
  calls without Channel context, and manager calls with the bound context.

See the [Go Extension reference](../../../reference/go/EXTENSIONS.md).

## App lifecycle params and uninstall config

`app.installed` and `app.uninstalled` receive `params` with `appId`, `channelId`, and
`installationId`. A reinstall issues a new `installationId`, so use it to ignore a late
`app.uninstalled` from an earlier installation. Older AppStore deployments omit it, so treat it
as optional and do not validate `params` with `.strict()`.

AppStore deletes the channel Config on uninstall. To clean up external resources created with a
channel's own credentials, opt in on the `app.uninstalled` hook with
`includeConfigFields: ["apiKey"]`. Only `app.uninstalled` accepts it: at most 32 unique names, each
1-255 characters without leading or trailing whitespace. Omitting it or registering `[]` opts out.
AppStore accepts it only for a single channel Config (`configScope: "channel"` without
`supportsMultiple: true`) whose listed fields are persisted (non-transient), and passes the values
from just before deletion in `context.config`. `context.config` is absent when nothing was stored,
so handle that case. Roll out AppStore support before registering the field, and test the
uninstall handler with and without `context.config`. See
[Config for uninstall cleanup](../../../reference/typescript/extensions/hook.md#config-for-uninstall-cleanup).

## Fixed webhook acknowledgements

Optional `webhook.response` works in both app and manager scopes. Set required
`statusCode` (200–299) and `contentType` (valid MIME type without newlines), plus
an optional string `body` (up to 64 KiB in UTF-8). Omitted body is empty; 204 and
205 require an empty body. The body is returned verbatim after durable outbox
acceptance, and does not imply that the app finished processing. Existing errors
and asynchronous retries remain unchanged.

Omitting `response`, including on re-registration, keeps or restores the default
202 JSON response with `deliveryId` and `status`. Custom responses do not inject
`deliveryId`; internal tracking retains it. XML input already uses `rawBodyBase64`.
Deploy the migration and all platform servers before using the new SDK setting.
See [fixed response examples](../../../reference/typescript/extensions/hook.md#fixed-acknowledgement-response)
for XML, empty bodies, and removal.

## Large webhook bodies by reference

Set `webhook.bodyDelivery: "reference"` when the app server limits request size.
An inline JSON webhook exceeds a 1 MiB request limit once its raw body passes about 450 KB. AppStore then sends `request.bodyRef` (`size`, `sha256`, optional
`contentType`) instead of `request.body` and `request.rawBodyBase64`, but only for
bodies it stored; other deliveries stay inline, so handle both. Read the body with
`NativeFunctionClient.getWebhookBody({ targetId, deliveryId }, appToken)` and check
`size` and `sha256` against `bodyRef` before verifying the provider signature.
The app role needs the default `getWebhookBody` permission. Another app's delivery,
a body that was not stored, and an expired body (14 days after receipt) all fail with
NotFound. Deploy the AppStore migration and servers first, then re-register with the
option; apps that omit it need no re-registration. Test both the inline and reference
inputs. See [bodies by reference](../../../reference/typescript/extensions/hook.md#large-bodies-by-reference).

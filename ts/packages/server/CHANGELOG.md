# @channel.io/app-sdk-server

## 0.49.0

### Minor Changes

- 3bee9d8: Update the messaging contract to match what Channel sends.

  - Add `inbox.getReplyMode` (`Messaging.inbox.getReplyMode()`, `InboxGetReplyMode{Input,Output}Schema`). It returns `"single"` for board-style apps where Channel can reply once per chat, or `"multiple"`. Channel calls it without a channel, so its handler receives the new `MessagingAppContext` (`Context` without `channel`).
  - Add optional `user` and `contacts` (`MessagingContactSchema`) to the `inbox.getWritingTypes` input. An absent key means the value was not provided; an empty `contacts` array means the user has no contact on the app's medium.
  - Fix `message.errorCode` to be a signed 32-bit number. Inputs to `getMediumMessageErrorReason` used to require a string and were rejected. Chat message inputs such as `onMediumMessageCreated` always carry this field, so Go apps could not decode them before this fix. Prebuilt `message` inputs do not carry it.
  - Make the chat metadata of the prebuilt `message` optional (`id`, `chatId`, `chatType`, `language`, `personId`, `channelId`, `createdAt`, `personType`). Channel sends only the content of the message being written (`blocks`, `buttons`, `files`, `customPayload`), so `prebuilt.validateEntity` rejected every real input before this fix.
  - Accept an absent or `null` `mediumTopicBuildKey` for `campaign` and `oneTimeMsg` in `prebuilt.validateEntity` and `prebuilt.getCustomEditorWam`, and add the `oneTimeMsg`, `campaign`, and `campaignMsg` snapshots to the `validateEntity` input.

  `MessagingMessage.errorCode` and `InboxGetMediumMessageErrorReasonInput.message.errorCode` change from `string` to `number`. `mediumTopicBuildKey` in the two prebuilt inputs and the chat metadata of `MessagingPrebuiltMessage` are now optional.

### Patch Changes

- Updated dependencies [8af1d28]
- Updated dependencies [742af92]
- Updated dependencies [189df82]
- Updated dependencies [de8b619]
- Updated dependencies [3bee9d8]
  - @channel.io/app-sdk-core@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [17e1d57]
  - @channel.io/app-sdk-core@0.48.0

## 0.47.1

### Patch Changes

- d9be0be: Support signature verification on the SDK's Function HTTP routes with `skipSignatureVerification: false`. New CLI projects using the bundled SDK version enable this setting and retain raw-body capture. Before enabling it in an existing project, configure the matching signing key, enable raw-body capture, and verify that Function callers sign requests.
  - @channel.io/app-sdk-core@0.47.1

## 0.47.0

### Minor Changes

- 9d69783: Support a time-limited second signing key for Function and datasource requests. A datasource configured to require token authentication must provide a signing key or an access-token validator.

### Patch Changes

- @channel.io/app-sdk-core@0.47.0

## 0.46.0

### Minor Changes

- c66d4f0: Use Zod 4.6.7 for runtime validation and its native JSON Schema exporter. Update app-owned Zod dependencies and schema definitions together when upgrading the SDK; Zod 3 schemas are no longer supported.

  Registration exports inline Draft 7 input schemas, including defaults and transforms. Unsupported non-JSON types and recursive schemas now fail registration explicitly. The shared Go registration fixture is regenerated from the same TypeScript schemas.

  Preserve redirect URL validation before URL normalization and the Issue comment body's 16,000 UTF-16 unit limit. New TypeScript starters and bundled examples use Zod 4. See the Zod migration reference for other validation and metadata differences.

### Patch Changes

- Updated dependencies [07614a1]
- Updated dependencies [c66d4f0]
  - @channel.io/app-sdk-core@0.46.0

## 0.45.0

### Minor Changes

- 7e7012a: Support `webhook.bodyDelivery: "reference"` on `webhook.received` hooks. AppStore then sends a stored large body as `request.bodyRef` (validate it with `WebhookBodyRefSchema`), and apps read the body with the new `NativeFunctionClient.getWebhookBody()` native function. Hooks that omit the field keep receiving `request.body` and `request.rawBodyBase64`. Deploy the AppStore side first: until then AppStore rejects registrations with `bodyDelivery`, and `getWebhookBody` is unavailable.

### Patch Changes

- Updated dependencies [7e7012a]
  - @channel.io/app-sdk-core@0.45.0

## 0.44.0

### Minor Changes

- 57d938f: Support optional `searchKeyword` in store profile metadata. Public App Store and related-app searches use these terms instead of the app title when present. Existing apps may omit the field.

### Patch Changes

- Updated dependencies [57d938f]
  - @channel.io/app-sdk-core@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [6314ed7]
  - @channel.io/app-sdk-core@0.43.1

## 0.43.0

### Patch Changes

- 301f0d1: Add optional Config-bound OAuth endpoint resolution and Go/TypeScript resolver contracts, including secret endpoint declarations. Redact resolver inputs, results, and errors in SDK logging. Existing static OAuth remains compatible.
- Updated dependencies [301f0d1]
- Updated dependencies [44edabe]
  - @channel.io/app-sdk-core@0.43.0

## 0.42.0

### Patch Changes

- Updated dependencies [73b923f]
  - @channel.io/app-sdk-core@0.42.0

## 0.41.0

### Patch Changes

- Updated dependencies [2997138]
- Updated dependencies [8d667cf]
  - @channel.io/app-sdk-core@0.41.0

## 0.40.0

### Patch Changes

- b241385: Add optional Issue subscription start/stop schemas and interfaces, plus trusted subscription context. These contracts require the corresponding App Store authorization and routing implementation before activation.

  Normalize invalid subscription inputs to the shared Issue invalidInput error contract.

- Updated dependencies [b241385]
  - @channel.io/app-sdk-core@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [13f39fa]
  - @channel.io/app-sdk-core@0.39.0

## 0.38.0

### Minor Changes

- e37d4e8: Restore typed `patchMessage` support for channel-scoped tokens, including `mediumSyncState` and `errorCode`. The app must request the `patchMessage` permission and obtain a token with that grant before calling it. Field masks use the Protobuf JSON comma-separated string format.

### Patch Changes

- Updated dependencies [07dd59f]
- Updated dependencies [e37d4e8]
  - @channel.io/app-sdk-core@0.38.0

## 0.37.0

### Minor Changes

- f12175f: Support `@Func({ deprecated: true })` and `@TestFunc({ deprecated: true })` to mark deprecated functions in discovery responses while keeping them callable. Preserve explicit `false` values and omit the field when unspecified.

### Patch Changes

- Updated dependencies [f12175f]
  - @channel.io/app-sdk-core@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [9dfedc7]
  - @channel.io/app-sdk-core@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [db0cdd9]
  - @channel.io/app-sdk-core@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [a952c8e]
  - @channel.io/app-sdk-core@0.34.0

## 0.33.1

### Patch Changes

- a6ac801: Mask private-key fields and PEM private-key strings in SDK diagnostic logs, including nested and encoded values. Handle circular arrays without interrupting logging.
  - @channel.io/app-sdk-core@0.33.1

## 0.33.0

### Patch Changes

- Updated dependencies [e6bd116]
  - @channel.io/app-sdk-core@0.33.0

## 0.32.0

### Minor Changes

- 78ec26e: Align the typed native API with the supported function catalog. This release removes APIs outside that catalog; use the exported native types and reference documentation when upgrading. Add scoped extension decorators and per-call transport logging and cancellation controls.
- ebaa4d5: Native Function debug logs now omit request and result payloads by default. Explicitly select `payloadLogging: "sanitized"` to log payloads with known sensitive keys redacted; arbitrary content is not redacted. API results and errors are unchanged.

### Patch Changes

- Updated dependencies [78ec26e]
  - @channel.io/app-sdk-core@0.32.0

## 0.31.1

### Patch Changes

- Updated dependencies [9f1cb0d]
  - @channel.io/app-sdk-core@0.31.1

## 0.31.0

### Patch Changes

- Updated dependencies [e47036b]
  - @channel.io/app-sdk-core@0.31.0

## 0.30.0

### Minor Changes

- 2fd7500: Align Issue v1 batch item errors with the common invalidInput contract. Replace the legacy invalidArgument/validationFailed item types. Coordinate rollout with the App Store definition migration and provider apps.

### Patch Changes

- Updated dependencies [2fd7500]
  - @channel.io/app-sdk-core@0.30.0

## 0.29.0

### Minor Changes

- 130c4ff: Add Issue Extension v1 types, validation schemas, canonical functions and server registration support for external issue search, lookup and transitions. Match the App Store V260 + V266 contract, including transition results without operationId.

### Patch Changes

- Updated dependencies [130c4ff]
  - @channel.io/app-sdk-core@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [97691ac]
  - @channel.io/app-sdk-core@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [28a8979]
  - @channel.io/app-sdk-core@0.27.0

## 0.26.0

### Patch Changes

- 8e738f3: Add optional OAuth before/after authorization hooks with allowlisted redirects,
  strict flow input/result schemas, and typed manager-authenticated flow Native
  operations. Infer known Native parameters and results in the WAM hook.
  Redact flow resume nonces and resume URLs from SDK logs.
- Updated dependencies [91c7950]
- Updated dependencies [c7467db]
- Updated dependencies [ea88a07]
- Updated dependencies [8e738f3]
  - @channel.io/app-sdk-core@0.26.0

## 0.25.0

### Minor Changes

- 9ddc724: Add the `suggestion:v1` extension contract and the
  `extension.suggestion.metadata.getTriggers` function for declaring URL and localized keyword
  triggers. TypeScript and Go apps can now expose validated static suggestion triggers for App Store
  registration.

### Patch Changes

- Updated dependencies [6798f5f]
- Updated dependencies [8a8cb45]
- Updated dependencies [4c100f1]
- Updated dependencies [ecfde4e]
- Updated dependencies [9ddc724]
  - @channel.io/app-sdk-core@0.25.0

## 0.24.2

### Patch Changes

- 63d3174: Deliver `teamChat.messageCreated` with the full immutable Channel Message snapshot instead of a flattened content subset.
- Updated dependencies [63d3174]
  - @channel.io/app-sdk-core@0.24.2

## 0.24.1

### Patch Changes

- Updated dependencies [a5e4958]
  - @channel.io/app-sdk-core@0.24.1

## 0.24.0

### Patch Changes

- Updated dependencies [494c902]
- Updated dependencies [836c817]
- Updated dependencies [3e4e4b1]
- Updated dependencies [65d4196]
- Updated dependencies [0ff5a85]
- Updated dependencies [2862b3d]
- Updated dependencies [8354525]
  - @channel.io/app-sdk-core@0.24.0

## 0.23.1

### Patch Changes

- Updated dependencies [186ad95]
  - @channel.io/app-sdk-core@0.23.1

## 0.23.0

### Minor Changes

- 2e304e0: Add the snapshot-free `userChat.opened` lifecycle Hook contract.
  Authenticated native calls accept an optional abort signal.

### Patch Changes

- f6141fc: Use the AppStore API host by default for native function and token requests.
- Updated dependencies [49eb8be]
- Updated dependencies [3db1aac]
- Updated dependencies [2e304e0]
  - @channel.io/app-sdk-core@0.23.0

## 0.22.0

### Patch Changes

- Updated dependencies [cd0e937]
- Updated dependencies [4b31e78]
- Updated dependencies [2794296]
  - @channel.io/app-sdk-core@0.22.0

## 0.21.1

### Patch Changes

- Updated dependencies [cc224b5]
  - @channel.io/app-sdk-core@0.21.1

## 0.21.0

### Minor Changes

- 48e466b: Allow NestJS apps to declare the `userAuthorization` Extension with `@Extension`.
- aac3364: Remove the extension-specific `registerAlfTasks` and `registerAppNotebooks` SDK APIs. Registering or refreshing ALF Task and Notebook extensions now uses the common `registerExtension` flow.

### Patch Changes

- d7c35d4: Defer datasource table authorization and dialect-specific syntax validation to AppStore and the configured database provider while preserving single-statement read-only guards.
- fb018c8: Keep recursive CTE declarations at the provider's top level when applying datasource row limits.
- Updated dependencies [aac3364]
  - @channel.io/app-sdk-core@0.21.0

## 0.20.1

### Patch Changes

- 2ca28c1: Add App Token-only paginated OAuth manager target discovery and a typed server client method.
- Updated dependencies [7632db8]
- Updated dependencies [2ca28c1]
  - @channel.io/app-sdk-core@0.20.1

## 0.20.0

### Minor Changes

- 5aeeb15: Allow functions to remain directly invokable while being omitted from public and test function discovery.

### Patch Changes

- @channel.io/app-sdk-core@0.20.0

## 0.19.1

### Patch Changes

- 2a83a7e: Harden token management for short-lived tokens and add optional storage-backed locking for cross-replica issue and refresh deduplication.
- 956cc26: Allow read-only datasource queries to contain SQL comments and literals while preserving write and multi-statement guards.
  - @channel.io/app-sdk-core@0.19.1

## 0.19.0

### Patch Changes

- Updated dependencies [b3b2ed3]
- Updated dependencies [56e6092]
  - @channel.io/app-sdk-core@0.19.0

## 0.18.2

### Patch Changes

- Updated dependencies [f00ae2b]
  - @channel.io/app-sdk-core@0.18.2

## 0.18.1

### Patch Changes

- Updated dependencies [6f0574d]
  - @channel.io/app-sdk-core@0.18.1

## 0.18.0

### Patch Changes

- 6dfd90d: Generate a current secure TypeScript starter, add first-class Messaging helpers, and verify WAM UI
  against Bezier React 4.0.0-next.14.
- Updated dependencies [6dfd90d]
- Updated dependencies [3cd63f2]
  - @channel.io/app-sdk-core@0.18.0

## 0.17.2

### Patch Changes

- 969c5bd: Recognize function input Zod errors across CommonJS and ESM module boundaries so validation failures consistently return HTTP 400.
  - @channel.io/app-sdk-core@0.17.2

## 0.17.1

### Patch Changes

- 68fd2df: Return HTTP 400 responses for invalid function inputs instead of treating Zod validation failures as internal server errors.
  - @channel.io/app-sdk-core@0.17.1

## 0.17.2

### Patch Changes

- Updated dependencies [f5ca25f]
  - @channel.io/app-sdk-core@0.17.2

## 0.16.5

### Patch Changes

- Updated dependencies [5e26385]
  - @channel.io/app-sdk-core@0.16.5

## 0.16.4

### Patch Changes

- Updated dependencies [180d31e]
- Updated dependencies [eb004ca]
  - @channel.io/app-sdk-core@0.16.4

## 0.16.3

### Patch Changes

- Updated dependencies [2b756e6]
  - @channel.io/app-sdk-core@0.16.3

## 0.16.2

### Patch Changes

- a863969: Harden datasource parsing and signature payload construction for large public inputs.
- Updated dependencies [1fe68d4]
  - @channel.io/app-sdk-core@0.16.2

## 0.16.1

### Patch Changes

- Updated dependencies [43c132f]
  - @channel.io/app-sdk-core@0.16.1

## 0.16.0

### Minor Changes

- 825e4bd: Replace the Store extension's runtime-oriented `profile` response with the persisted App Store metadata contract. `getStoreProfile` now returns `relatedAppIds` and localized `i18nMap` content (`images`, `intro`, and `faqs`) directly.

### Patch Changes

- Updated dependencies [825e4bd]
  - @channel.io/app-sdk-core@0.16.0

## 0.15.8

### Patch Changes

- 18aaa89: Add notebook extension contracts and native app notebook helpers.
- Updated dependencies [18aaa89]
  - @channel.io/app-sdk-core@0.15.8

## 0.15.7

### Patch Changes

- c5c6735: Map datasource INT256 and UINT256 columns to Arrow Decimal256.
  - @channel.io/app-sdk-core@0.15.7

## 0.15.6

### Patch Changes

- 3b2f92d: Split datasource Arrow IPC messages into protocol dataHeader/dataBody frames for gRPC query streams.
- Updated dependencies [e894a35]
  - @channel.io/app-sdk-core@0.15.6

## 0.15.5

### Patch Changes

- d69aabf: Add typed AppDataTable native function contracts, reusable schemas, and server client wrappers.
- Updated dependencies [d69aabf]
  - @channel.io/app-sdk-core@0.15.5

## 0.15.4

### Patch Changes

- 4d45a8d: Add datasource gRPC access-token metadata and HMAC signature verification helpers.
  - @channel.io/app-sdk-core@0.15.4

## 0.15.3

### Patch Changes

- Updated dependencies [5add83e]
  - @channel.io/app-sdk-core@0.15.3

## 0.15.2

### Patch Changes

- c417252: Expose datasource gRPC route metadata and routed ExecuteQuery handler helpers.
  - @channel.io/app-sdk-core@0.15.2

## 0.15.1

### Patch Changes

- 95bd9a3: Retry extension auto-registration with exponential backoff so transient App Store callbacks during app startup do not fail registration.
- a8086c0: Expose datasource ExecuteQuery gRPC metadata and app identity context to TypeScript handlers.
  - @channel.io/app-sdk-core@0.15.1

## 0.15.0

### Minor Changes

- b5c8423: Add optional PostgreSQL and BigQuery Storage datasource executors that stream query results as Arrow IPC chunks without materializing the full result set.

### Patch Changes

- @channel.io/app-sdk-core@0.15.0

## 0.14.0

### Minor Changes

- 77e681f: Add datasource JSON-RPC metadata helpers, common proto metadata DTOs, and datasource gRPC query helpers for BigQuery and PostgreSQL app servers.

### Patch Changes

- Updated dependencies [77e681f]
  - @channel.io/app-sdk-core@0.14.0

## 0.13.1

### Patch Changes

- e032812: Add polling extension schemas, interfaces, decorator support, documentation, and CLI scaffold with required target channel resolver support.
- Updated dependencies [e032812]
  - @channel.io/app-sdk-core@0.13.1

## 0.13.0

### Minor Changes

- 3c0a968: Add test-only app function support through `TestFunc`, `ChannelApp.testFunction`, and `extension.core.function.getTestFunctions`.

### Patch Changes

- Updated dependencies [3c0a968]
  - @channel.io/app-sdk-core@0.13.0

## 0.12.1

### Patch Changes

- Updated dependencies [79a68d9]
  - @channel.io/app-sdk-core@0.12.1

## 0.12.0

### Patch Changes

- Updated dependencies [f343d9a]
  - @channel.io/app-sdk-core@0.12.0

## 0.11.1

### Patch Changes

- 639d45e: Normalize snake_case params to camelCase during messaging extension input validation and accept protobuf JSON numeric strings in messaging schemas.
- Updated dependencies [639d45e]
  - @channel.io/app-sdk-core@0.11.1

## 0.11.0

### Minor Changes

- f60c575: Add Store extension authoring schemas, helper API, decorator name support, and documentation for self-serve AppStore profile content.

### Patch Changes

- Updated dependencies [f60c575]
- Updated dependencies [60883af]
  - @channel.io/app-sdk-core@0.11.0

## 0.10.0

### Minor Changes

- 711c51a: Add typed function call errors that serialize to JSON-RPC error responses.

### Patch Changes

- Updated dependencies [711c51a]
  - @channel.io/app-sdk-core@0.10.0

## 0.9.1

### Patch Changes

- Updated dependencies [7496ae4]
  - @channel.io/app-sdk-core@0.9.1

## 0.9.0

### Patch Changes

- Updated dependencies [8e0736f]
- Updated dependencies [0ef1e25]
  - @channel.io/app-sdk-core@0.9.0

## 0.8.0

### Minor Changes

- fb345ff: Add Messaging extension schemas and typed Native Function contracts.

  Expose `NativeFunctionClient` and `TokenManager` from `ChannelAppModule` so NestJS apps can reuse SDK-managed native function tokens. `TokenManager` now issues app/channel tokens through AppStore native functions, caches tokens, refreshes them with an expiry buffer, and falls back to issuing a new token when refresh fails.

  Deprecate the legacy `AppStoreClient` and `ChannelAppSimpleService` APIs. They are unused by the SDK and are scheduled for removal in the next minor release.

### Patch Changes

- Updated dependencies [fb345ff]
  - @channel.io/app-sdk-core@0.8.0

## 0.7.3

### Patch Changes

- Updated dependencies [cb27802]
  - @channel.io/app-sdk-core@0.7.3

## 0.7.2

### Patch Changes

- 46f0eca: Add transient and media storage class support to config extension schemas for draft-only and media-backed setup inputs.
- Updated dependencies [46f0eca]
  - @channel.io/app-sdk-core@0.7.2

## 0.7.1

### Patch Changes

- 6f80f9b: Add WMS supported commerce metadata function contracts.
- Updated dependencies [6f80f9b]
  - @channel.io/app-sdk-core@0.7.1

## 0.7.0

### Minor Changes

- 63114c2: Add the first-class `config` extension surface, including schema exports, interfaces, decorator support, and `context.config` for runtime handlers and tests.

  Align the config schema with AppStore's setup WAM contract and mark the legacy API key extension as deprecated for new setup surfaces.

### Patch Changes

- Updated dependencies [63114c2]
  - @channel.io/app-sdk-core@0.7.0

## 0.6.12

### Patch Changes

- Updated dependencies [58b6f4d]
  - @channel.io/app-sdk-core@0.6.12

## 0.6.11

### Patch Changes

- Updated dependencies [a4bb85f]
  - @channel.io/app-sdk-core@0.6.11

## 0.6.10

### Patch Changes

- Updated dependencies [3f72725]
  - @channel.io/app-sdk-core@0.6.10

## 0.6.9

### Patch Changes

- d0ca565: Redact sensitive values from debug logs in the server SDK.

  Native function and NestJS debug logging now masks secrets, access tokens,
  refresh tokens, auth tokens, and api credentials before printing request or
  response payloads. The native client docs also clarify that TokenManager should
  be used when callers need built-in token caching and refresh behavior.

  - @channel.io/app-sdk-core@0.6.9

## 0.6.8

### Patch Changes

- 4abf7b5: Add `messaging` back to ExtensionName alongside `messenger` for backward compatibility with legacy inbox messaging extensions.
- Updated dependencies [4abf7b5]
  - @channel.io/app-sdk-core@0.6.8

## 0.6.7

### Patch Changes

- c0fe9be: Rename extension name `messaging` to `messenger` to match the app-store extension definition.
- Updated dependencies [c0fe9be]
  - @channel.io/app-sdk-core@0.6.7

## 0.6.6

### Patch Changes

- Updated dependencies [6220b54]
  - @channel.io/app-sdk-core@0.6.6

## 0.6.5

### Patch Changes

- Updated dependencies [8f520b2]
  - @channel.io/app-sdk-core@0.6.5

## 0.6.4

### Patch Changes

- 52940de: Add first-class hook extension metadata support with `@Extension({ name: "hook" })`,
  `GetHooksOutputSchema`, `HookExtensionInterface`, and CLI/docs updates for the
  flat AppStore hook registration spec.
- Updated dependencies [52940de]
  - @channel.io/app-sdk-core@0.6.4

## 0.6.3

### Patch Changes

- 9c3deb7: Allow `@Extension({ name: "wms" })` so the published server SDK matches the WMS interfaces and function names already exported by `@channel.io/app-sdk-core`.
  - @channel.io/app-sdk-core@0.6.3

## Unreleased

### Patch Changes

- Allow `@Extension({ name: "wms" })` now that `@channel.io/app-sdk-core` ships WMS extension
  interfaces and function names.

## 0.6.2

### Patch Changes

- 0c8ad81: Add messaging to SDK extension names
  - @channel.io/app-sdk-core@0.6.2

## 0.6.1

### Patch Changes

- b1919ce: Remove the legacy unversioned function endpoint and keep app function handling on versioned `/functions/:version` routes only.
  - @channel.io/app-sdk-core@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [e707ff7]
  - @channel.io/app-sdk-core@0.6.0

## 0.5.0

### Minor Changes

- aa9a650: Remove the legacy `registerCommands` native client API and move command registration to
  `registerExtension("command", "v1")` with `extension.command.metadata.getCommands`.

  Widget and custom tab SDK surfaces now match AppStore's metadata-driven registration
  flow too. Widget extensions use `extension.widget.metadata.getWidgets`, custom tab
  extensions use `extension.customtab.metadata.getCustomTabs`, and both metadata
  responses default `systemVersion: "v1"` when omitted. Widget/custom tab schemas,
  interfaces, and CLI scaffolds were updated to point at metadata discovery plus
  plain app functions referenced by `actionFunctionName`.

### Patch Changes

- Updated dependencies [aa9a650]
  - @channel.io/app-sdk-core@0.5.0

## 0.4.2

### Patch Changes

- Updated dependencies [cdc5ff3]
  - @channel.io/app-sdk-core@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies [1c404bb]
  - @channel.io/app-sdk-core@0.4.1

## 0.4.0

### Minor Changes

- 1053ead: Unify context types and improve server infrastructure
  - Remove `ExtensionContext` and `FunctionContext`; unify into single `Context` type aligned with Go `ChannelContext`
  - Add `apiCredentials` to `Context`
  - Change `ValidateCredentialsInput` from wrapped object to flat record; remove `ValidateCredentialsInputSchema`
  - Update `ApiKey` extension schema and CLI `add` command
  - Improve `NativeFunctionClient` design and add token caching to `ChannelAppService`
  - Fix extension registration timing based on `HttpAdapterHost`

### Patch Changes

- Updated dependencies [1053ead]
  - @channel.io/app-sdk-core@0.4.0

## Unreleased

### Breaking Changes

- **FunctionContext 제거**: `FunctionContext` 삭제, `Context` (`@channel.io/app-sdk-core`) 직접 사용
  - `import type { FunctionContext }` → `import type { Context } from "@channel.io/app-sdk-core"`
- **NativeFunctionClient config**: `appId`, `appSecret`을 config에서 제거. 각 메서드에 명시적 인자로 전달 (pure HTTP transport layer)

### Features

- **토큰 캐싱**: `ChannelAppService`에 accessToken 캐싱/리프레시 로직 추가 (5분 버퍼, refresh 우선 전략)
- **Extension 등록 타이밍 수정**: `onApplicationBootstrap` + `server.once("listening")`으로 HTTP 서버 준비 후 등록
- **디버그 로그 강화**: debug 모드에서 함수 호출 시 request 전체와 output 로그 출력
- **useFactory 타입 개선**: `ChannelAppModuleAsyncOptions.useFactory` 인자를 `any[]`로 변경하여 `as any` 캐스트 불필요

## 0.3.1

### Patch Changes

- b8a33ba: Add "order" to valid SDK extension names
  - @channel.io/app-sdk-core@0.3.1

## 0.3.0

### Minor Changes

- ### Bug Fixes
  - **SignatureGuard**: Fix raw body handling for HMAC signature verification

  ### Features
  - **TokenManager**: TTL-based token caching with auto-refresh, thundering herd prevention, app/channel/manager/user token support
  - **MessageBuilder**: Chaining API for message composition with typed blocks, buttons, files, and mention() helper
  - **Native Function Types**: Typed wrappers for registerExtension, registerCommands, registerAlfTasks, getAlfTaskVersions
  - **ProxyAPI Types**: Typed wrappers for writeGroupMessage, getManager, searchManagers, getUser, and 11 more Channel API functions
  - **Core Extension**: Auto-register "core" extension for apps without @Extension decorators
  - **CJS Compatibility**: Add "default" export condition for CommonJS consumers

### Patch Changes

- cfb8641: Add "default" condition to package exports for CJS compatibility

  Generated NestJS apps compile to CommonJS (`"module": "commonjs"`), but the SDK
  only had `"import"` condition in exports, causing `ERR_PACKAGE_PATH_NOT_EXPORTED`
  at runtime. Adding `"default"` as a fallback condition resolves this.

- Updated dependencies [cfb8641]
- Updated dependencies
  - @channel.io/app-sdk-core@0.3.0

## 0.2.0

### Minor Changes

- 8c75548: Allow standalone @Func registration without @Extension decorator. Custom business functions can now be registered with @Func alone, while @Extension is restricted to SDK interface names (oauth, apikey, calendar, messenger, command, widget, customtab, commerce, alfTask).

### Patch Changes

- @channel.io/app-sdk-core@0.2.0

## 0.1.1

### Patch Changes

- 9e5680f: Add "default" condition to package exports for CJS compatibility

  Generated NestJS apps compile to CommonJS (`"module": "commonjs"`), but the SDK
  only had `"import"` condition in exports, causing `ERR_PACKAGE_PATH_NOT_EXPORTED`
  at runtime. Adding `"default"` as a fallback condition resolves this.

- Updated dependencies [9e5680f]
  - @channel.io/app-sdk-core@0.1.1

## 0.1.0

### Minor Changes

- Initial release of Channel.io App SDK packages

### Patch Changes

- Updated dependencies
  - @channel.io/app-sdk-core@0.1.0

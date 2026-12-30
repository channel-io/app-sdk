# Go Extensions

For the overall Go app model, Function lifecycle, server, authentication, and native calls, start with the [Go SDK Reference](README.md). This document covers Extension builders and advanced implementation patterns.

Go extension helpers use fluent builders instead of TypeScript decorators.
Each builder declares the extension for auto-registration and registers selected
functions with generated schemas.

```go
app.Use(command.Extension().
  GetCommands(command.StaticCommands(command.Config{
    Name: "meeting",
    Scope: command.ScopeDesk,
    ActionFunctionName: "commands.meeting.execute",
    AlfMode: command.AlfModeDisable,
  })).
  Execute("commands.meeting.execute", executeMeeting),
)
```

For custom extensions or gaps, use the generic builder:

```go
app.Use(extension.New("custom").
  ExtensionFunc(
    "metadata.getProfile",
    appsdk.Input[extension.Empty](),
    appsdk.Output[Profile](),
    appsdk.Handle(extension.Static(Profile{})),
  ).
  Func("custom.runtime.execute", appsdk.Input[Input](), appsdk.Output[Output](), appsdk.Handle(execute)),
)
```

Inside a family-specific builder, use `ExtensionFunction` when you want the
same relative naming style as TypeScript decorators:

```go
app.Use(command.Extension().
  ExtensionFunction(
    "command.execute",
    appsdk.Input[command.ExecuteRequest](),
    appsdk.Output[command.ActionResult](),
    appsdk.Handle(execute),
  ),
)
```

Use `Function` when the handler is a plain app function referenced by metadata,
such as `commands.meeting.execute` or `widgets.quickActions.action`.

For generated proto DTOs, use the proto registration helper when you register a
function directly:

```go
appsdk.MustRegisterProto(app, wms.FunctionGetOrders, getOrders)
```

When only the request DTO has moved to SDK proto types and the response still
comes from an existing app/service DTO, use proto input registration:

```go
appsdk.MustRegisterProtoInput(app, wms.FunctionGetOrders, getOrders)
```

Extension output types should still be SDK-owned when the fields are part of the
shared app contract. If an app needs to add provider-specific fields to an
otherwise standard output, return the SDK output plus top-level extra fields:

```go
appsdk.MustRegisterProtoInput(
  app,
  wms.FunctionGetOrders,
  func(ctx context.Context, fnCtx appsdk.Context, input *wms.GetOrdersRequest) (any, error) {
    return appsdk.WithExtraFields(
      &wms.GetOrdersResponse{Orders: []*wms.Order{}},
      appsdk.ExtraFields{"shopId": "provider-shop-id"},
    ), nil
  },
  appsdk.ExtensibleOutput[wms.GetOrdersResponse](
    schema.Property("shopId", map[string]any{"type": "string"}),
  ),
)
```

Extra fields are merged into the result JSON object, not nested under an
`extra` key. They must not reuse a field already defined by the SDK output type.
For nested app-specific fields, patch the canonical output schema at the object
path you are extending:

```go
wms.FunctionOptions(
  wms.FunctionGetOrders,
  appsdk.PatchOutputSchema(schema.ExtendObjectAt(
    "orders[]",
    schema.Property("shopId", map[string]any{"type": "string"}),
  )),
)
```

The path syntax uses `.` for object properties and `[]` for array items.

Family builders such as `commerce.Extension()` and `wms.Extension()` use proto JSON handling
internally, so app handlers receive SDK DTOs while the wire format stays camelCase JSON.

## Builder Packages

| Extension  | Go package             |
| ---------- | ---------------------- |
| Config     | `extension/config`     |
| OAuth      | `extension/oauth`      |
| Calendar   | `extension/calendar`   |
| Command    | `extension/command`    |
| Widget     | `extension/widget`     |
| Custom tab | `extension/customtab`  |
| Hook       | `extension/hook`       |
| Polling    | `extension/polling`    |
| Suggestion | `extension/suggestion` |
| Store      | `extension/store`      |
| DataSource | `extension/datasource` |
| Commerce   | `extension/commerce`   |
| Messaging  | `extension/messaging`  |
| ALF task   | `extension/alftask`    |
| Notebook   | `extension/notebook`   |
| WMS        | `extension/wms`        |
| Mail relay | `extension/mailrelay`  |
| Custom     | `extension`            |

The Hook package exports `TeamChatMessageCreatedInput`,
`TeamChatMessageCreatedResult`, and constants for every terminal result. The
input carries the full serialized Channel Message in `Snapshot`; read thread,
writer, and content fields from that `structpb.Struct`. Register
`TypeTeamChatMessageCreated` through `StaticHooks` and keep the referenced
action handler as an ordinary app Function.

`TypeAppInstalled` and `TypeAppUninstalled` handlers receive `params` with
`appId`, `channelId`, and `installationId`; older AppStore deployments omit
`installationId`, so do not reject unknown or missing params fields. To receive
fields of a single channel Config in `fnCtx.Config` on uninstall, register
`&hook.Config{Type: hook.TypeAppUninstalled, ActionFunctionName: "...",
IncludeConfigFields: []string{"apiKey"}}`. `GetHooks` and `StaticHooks` reject
the field on other hook types, more than 32 names, duplicates, and names that
are empty, longer than 255 characters, or padded with whitespace. AppStore
additionally requires persisted fields of a channel Config without
`supportsMultiple`, and omits `fnCtx.Config` when nothing was stored. See
[Config for uninstall cleanup](../typescript/extensions/hook.md#config-for-uninstall-cleanup).

Optional `TypeOAuthBeforeAuthorization` and `TypeOAuthAfterAuthorization` hooks
also use ordinary app Functions. Declare `RedirectOrigins` as canonical HTTPS
origins (an empty list permits only continuation), accept `OAuthFlowHookInput`,
and return `OAuthFlowHookResult` with `OAuthFlowResultContinue` or
`OAuthFlowResultRedirect` plus `Url: proto.String(...)`. Register the handler
with `HandleProto` so its wire format remains camelCase. Other hook types must
not declare redirect origins. See the [OAuth flow hook contract](../typescript/extensions/hook.md#optional-oauth-flow-hooks)
for validation and retry semantics: handlers run as system, the before hook has
no credential, and the after hook gets the exact newly saved credential in
`Context.AuthToken`. An unfinished after hook does not revoke that credential.
Go proto JSON omits an empty repeated `RedirectOrigins` list on the wire. The
platform and published metadata schema accept this omission as an empty allowlist,
so it permits continuation and rejects every redirect. TypeScript metadata explicitly
declares `[]`; its parser restores the empty list when reading Go responses.
Both `GetHooks` and `StaticHooks` validate flow-hook origins before returning them,
including rejection of uppercase hosts and explicit default port `:443`.

Authorization hooks can optionally set `Display: &oauth.OAuthStepDisplay{...}`;
the provider uses the same type in `AuthorizationDisplay`. Set `Icon` with
`proto.String(oauth.OAuthStepIconInstallation)` or the `Account`, `Organization`,
`Permission`, and `Settings` constants. Omitting it selects the platform default.
The metadata handlers validate these fields; other hook types reject `Display`.
Results may add `Detail: proto.String("example-organization")` (up to 200 characters).
Ordinary Function handlers can call `hook.ValidateOAuthFlowHookResult` before returning;
App Store also validates the result and the redirect allowlist.
Native flow responses expose optional `Steps`, and flow requests accept `Language`.
See [step presentation](../typescript/extensions/oauth.md#optional-oauth-step-presentation)
for text limits, translations, progress, and compatibility. Enable these fields only
after platform support is deployed; this change does not migrate the GitHub app.

Server-side extension DTOs are defined in proto first. Go extension packages
either expose generated DTOs directly, as `extension/wms` and
`extension/messaging` do, or expose `Proto*` aliases alongside existing
hand-written ergonomic structs. App code should import the family package rather
than the generated internal package.

```go
app.Use(messaging.Extension().
  InboxOnMediumMessageCreated(func(
    ctx context.Context,
    fnCtx appsdk.Context,
    input *messaging.OnMediumMessageCreatedInput,
  ) (*messaging.OnMediumMessageCreatedOutput, error) {
    return &messaging.OnMediumMessageCreatedOutput{
      SendResult: &messaging.SendResult{SendState: "succeeded"},
    }, nil
  }),
)
```

For rollout or app-specific gaps, the messaging builder still supports
`Function(...)` and `ExtensionFunction(...)` so SDK-based and existing handlers
can be mixed in one app.

The messaging payload rules are described in the
[TypeScript contract details](../typescript/extensions/messaging.md#contract-details).
A few of them read differently in Go:

- `InboxGetReplyMode` returns `messaging.ReplyModeSingle` or
  `messaging.ReplyModeMultiple`. Channel calls it without a channel, so
  `fnCtx.Channel.ID` is empty.
- In the `InboxGetWritingTypes` input, `GetUser()` is nil when the user is not
  provided. `GetContacts()` cannot tell an absent list from an empty one. When it
  is empty, look the contacts up yourself.
- `GetMediumTopicBuildKey()` is empty for `campaign` and `oneTimeMsg` entities
  that have no topic key. In `PrebuiltValidateEntity`, `GetOneTimeMsg()`,
  `GetCampaign()`, and `GetCampaignMsg()` return the snapshots as
  `*structpb.Struct`, or nil when Channel does not provide them.
- The prebuilt `GetMessage()` carries only the content of a message being
  written: blocks, buttons, files, and custom payload. Chat metadata getters such
  as `GetId()` and `GetChatId()` return empty strings.

## Commerce Extension

Use `extension/commerce` for new commerce order-management apps:

```go
app.Use(commerce.Extension().
  GetAppConfigs(handler.GetAppConfigs).
  GetOrders(handler.GetOrders).
  RequestCancelOrder(handler.RequestCancelOrder).
  RequestReturnOrder(handler.RequestReturnOrder).
  AcceptReturnOrder(handler.AcceptReturnOrder).
  RequestExchangeOrder(handler.RequestExchangeOrder).
  GetExchangeableItems(handler.GetExchangeableItems).
  ChangeShippingAddress(handler.ChangeShippingAddress).
  CreateOrder(handler.CreateOrder).
  GetProducts(handler.GetProducts))
```

Commerce uses stable ID-based orders and structured action results. Validate current provider state
and use an idempotency key before every mutation.

## WMS Extension

Use `extension/wms` for warehouse-management apps. WMS request and response DTOs
are generated from `extension.proto` and handled with proto JSON.

```go
app.Use(wms.Extension().
  OrderGetOrders(func(ctx context.Context, fnCtx appsdk.Context, input *wms.OrderGetOrdersRequest) (*wms.OrderGetOrdersResponse, error) {
    return &wms.OrderGetOrdersResponse{Orders: []*wms.OrderV2{}}, nil
  }),
)
```

## DataSource Extension And Query Server

Datasource metadata is served through JSON-RPC extension functions:

- `extension.datasource.catalog.listCatalogs`
- `extension.datasource.catalog.listTables`
- `extension.datasource.catalog.describeTable`
- optional `extension.datasource.query.authorizeQuery`

Query execution is not a JSON-RPC function. Implement
`io.channel.datasource.v1.DataSourceService.ExecuteQuery` with
`datasource/grpc` and stream `QueryChunk` values.

```go
app.Use(datasource.StaticMetadata(datasource.Metadata{
  Catalogs: []datasource.Catalog{
    {Alias: "bigquery", Dialect: datasource.DialectBigQuery},
  },
  Tables: []datasource.TableListing{
    {
      Table: datasource.Table{
        Name: "orders",
        LocalCatalogAlias: "bigquery",
        ManagerAccess: datasource.ManagerAccessOwner,
      },
    },
  },
  Definitions: []datasource.TableDefinition{
    {
      Table: datasource.Table{Name: "orders", LocalCatalogAlias: "bigquery"},
      Columns: []datasource.Column{
        {Name: "channel_id", Type: "STRING", Nullable: false, PartitionKey: true},
        {Name: "order_id", Type: "STRING", Nullable: false},
      },
      PrimaryKey: []string{"channel_id", "order_id"},
    },
  },
}))
```

Add query authorization only when the app needs dynamic row scope:

```go
app.Use(datasource.StaticMetadata(metadata).
  AuthorizeQuery(func(ctx context.Context, fnCtx appsdk.Context, input *datasource.AuthorizeQueryInput) (*datasource.AuthorizeQueryOutput, error) {
    scopeKeys, err := loadQueryEntitlements(ctx, fnCtx.Channel.ID, input.GetTables())
    if err != nil {
      return nil, err
    }
    return &datasource.AuthorizeQueryOutput{
      Authorized: true,
      Filters: []*datasource.QueryFilter{
        {Table: "orders", Column: "scope_key", Values: scopeKeys},
      },
    }, nil
  }))
```

`AuthorizeQuery` is optional and is registered only when the builder method is
used, or when `FromProvider` receives a provider that also implements
`QueryAuthorizer`. AppStore calls it once immediately before an actual query,
passes canonical table/column access metadata instead of raw SQL, and rewrites
the query from structured string allow-list filters. Empty values yield zero
rows. The call has a 2-second timeout, no retry or cache, and fails closed. Keep
the handler read-only, do not log filter values, and do not recursively call the
same datasource query path.

Set `ManagerAccess` to `datasource.ManagerAccessOwner` when only channel
Owner-role managers may discover, describe, or query a table. Use
`datasource.ManagerAccessAll`, or leave it empty, to allow all channel managers.
AppStore remains the authorization authority.

For production BigQuery sources, use the Storage API executor. It creates a
query job, waits for the destination result table, and relays BigQuery Storage
Arrow schema/record batches without materializing rows as JSON.

```go
executor, err := bigquery.NewExecutor(ctx, bigquery.Config{
  ProjectID: "example-project",
  CredentialsEnvVars: []string{
    "BIGQUERY_CREDENTIALS_JSON",
  },
  Sources: []bigquery.SourceConfig{
    {
      SourceID:  "bigquery",
      DatasetID: "example_dataset",
      Tables: []datasource.TableConfig{
        {Name: "orders", TenantColumn: "channel_id"},
      },
    },
  },
})
if err != nil {
  return err
}

managed := grpcdatasource.NewManagedServer(
  grpcdatasource.NewExecuteQueryHandler(executor),
  grpcdatasource.ManagedServerConfig{
    Enabled:    true,
    Port:       "8443",
    SigningKey: os.Getenv("APP_SIGNING_KEY"),
    AuthRequired: true,
  },
)
```

AppStore calls datasource gRPC with `x-access-token` and `x-signature`
metadata. The SDK verifies `x-signature` with the hex-encoded app signing key,
then exposes the decoded access-token identity through
`AccessTokenIdentityFromContext(ctx)`.

When one gRPC endpoint serves multiple apps, resolve the signing key from the
access token's app scope and route by `identity.AppID`.

```go
func signingKeyResolver(_ context.Context, identity grpcdatasource.AccessTokenIdentity) (string, error) {
  switch identity.AppID {
  case os.Getenv("APP_A_ID"):
    return os.Getenv("APP_A_SIGNING_KEY"), nil
  case os.Getenv("APP_B_ID"):
    return os.Getenv("APP_B_SIGNING_KEY"), nil
  default:
    return "", fmt.Errorf("unsupported datasource app id: %s", identity.AppID)
  }
}

managed := grpcdatasource.NewManagedServer(
  grpcdatasource.NewExecuteQueryHandler(queryExecutor),
  grpcdatasource.ManagedServerConfig{
    Enabled:            true,
    Port:               "8443",
    SigningKeyResolver: signingKeyResolver,
    AuthRequired:       true,
  },
)
```

For PostgreSQL, use `datasource/postgres.NewExecutor(...)` or the generic
`datasource/sqlrunner.NewExecutor(...)` with any `database/sql` driver. The SQL
runner streams `sql.Rows` into Arrow IPC schema and record-batch chunks by
batch, so it does not keep the full result in memory.

```go
executor, err := postgres.NewExecutor(ctx, postgres.Config{
  Sources: []postgres.SourceConfig{
    {
      SourceID: "postgresql",
      DSNEnv:   "APP_DATABASE_URL",
      Tables:   []datasource.TableConfig{{Name: "orders", TenantColumn: "channel_id"}},
    },
  },
})
```

`datasource/bigquery.NewHandler(...)` and `datasource/postgresql.NewHandler(...)`
remain available for custom row emitters or existing app-owned query paths, but
new production data sources should prefer the executor helpers above.

## Mail Relay Extension

Use `extension/mailrelay` for normalized inbound mail delivery:

```go
app.Use(mailrelay.Extension().OnMailReceived(handler.OnMailReceived))
```

Deduplicate `sesMessageId` before side effects. Return `retryableFailure` only for temporary
failures, and never log or return raw MIME, attachment data, relay tokens, or provider PII.

## Issue creation

Issue creation is an optional pair of `extension.issue.core.getCreateSchema` and
`extension.issue.core.createIssue` functions. Use the Issue builder and its request and
response types; existing read-only implementations do not need to register the pair.
The shared contract, form validation, pagination, account binding, and recovery semantics
are described in the [Issue extension reference](../typescript/extensions/issue.md).
The SDK definitions alone do not enable platform routing.

## Issue comment creation

`extension.issue.core.createComment` is independently optional. Use the Issue builder's
`CreateComment` with `CreateCommentRequest` and `CreateCommentResponse`. Authenticate the manager's personal account and
authorize the stable target `issueId`; `accountRef` must exactly match the bound account.
The body must be nonblank and at most 16,000 UTF-16 code units, without transformation.
Use a dedicated lowercase UUIDv4 request ID per logical comment. Success returns a nonempty
comment ID and optionally an absolute HTTPS URL.

Durably deduplicate the same request and reject reuse with changed input. Recovery-only
requests read a recorded result, including by a previously recorded provider comment ID;
no record must not cause a new write. Do not resend a write whose outcome is unknown;
recover the recorded result instead. Provider-specific behavior belongs in the adapter,
not the wire contract. The SDK definition requires the corresponding platform function
definition before invocation.

## Issue updates, metadata, and search filters

`extension.issue.core.getUpdateSchema` and `extension.issue.core.updateIssue` form an optional pair
on the Issue builder (`GetUpdateSchema` / `UpdateIssue`). `ExternalIssue` additionally supports
optional `Assignees`, `Tags`, and `Priority`, and `SearchIssuesRequest` supports optional
`AssigneeIds`, `States`, and `TagIds` filters.

In the `UpdateIssue` handler, check `req.GetRecoveryOnly()` before applying any changes. If true,
return the recorded result for the original request or `outcomeUnknown` without writing, even
when the request includes changes. For ordinary updates, reject a stale `StateToken` with
`conflict`. The caller must call `getUpdateSchema` again before retrying. See the
[Issue extension reference](../typescript/extensions/issue.md#handling-update-requests)
for the full handling rules.

# Go Server And Routing

## Default Server

Use `server.Run` when the app does not already own an HTTP framework:

```go
app := appsdk.New(appsdk.Options{
  AppID:     os.Getenv("APP_ID"),
  AppSecret: os.Getenv("APP_SECRET"),
})

if err := server.Run(
  app,
  server.WithAddr(":8080"),
  server.WithSignature(os.Getenv("SIGNING_KEY")),
  server.WithAutoRegister(),
); err != nil {
  log.Fatal(err)
}
```

The default Function route is `PUT /functions/:version`. Register the `/functions` root in the
developer portal. Versioned discovery appends the registered system version, while callers without a
system version can invoke the bare root. If no managed ingress maps that root to `/functions/v1`,
mount it to the same verified SDK handler:

```go
server.Engine().PUT("/functions", server.Handler().Handle)
```

Do not create a second dispatcher or bypass the SDK signature option.

The `:version` route parameter and request `systemVersion` carry the AppStore system contract; they
do not select separate developer-defined Function implementations. After signature verification,
the current SDK dispatches against one registered handler catalog using the exact request `method`.
Use distinct Function names such as `orders.getV2` when an app-owned standalone contract must evolve
without breaking existing callers.

## Existing Gin Server

Mount the SDK route on an existing engine:

```go
router := gin.New()
route := sdkgin.NewRoute(
  app,
  sdkgin.WithSignature(os.Getenv("SIGNING_KEY")),
  sdkgin.WithAutoRegister(),
)
route.Mount(router)
```

Use `sdkgin.WithEngine` with `sdkgin.NewServer` when the SDK should mount and run an existing engine. Use `sdkgin.NewHandler` or `NewHandlerRoute` only when an existing request registry implements `RequestHandler`; new apps should normally use `appsdk.App` directly.

## Signature Verification

`server.WithSignature` and `sdkgin.WithSignature` verify the Base64 HMAC-SHA256 `x-signature` over the exact raw request body with the hex-encoded Signing Key. The Gin handler reads raw bytes, verifies them, and only then unmarshals the Function request.

An empty Signing Key disables validation, so reject missing configuration at process startup instead of passing an empty value in production. `WithSignatureError` can customize the HTTP status and body, but it must not reveal secrets or request content.

To rotate a key, deploy `WithSignatureRotation(newKey, oldKey, expiresAt)` on every receiver before activating the new key in AppStore. The expiry is exclusive, and only the new key is accepted after it. For datasource gRPC, use `ManagedServerConfig.SigningKey` with `SigningKeyOverlap`, or return both keys from `SigningKeysResolver` for the current app identity. Remove the old key from the deployment after the transition.

For App Store-managed rotations, use `WithManagedSignature(appID, currentKey, signing.ManagedRotation{CandidateKey: newKey, LoadPolicy: loader})` before activation. Obtain the loader from `signing.NewPolicyLoader` with a trusted App Store HTTPS origin and an app access-token provider such as `native.TokenManager`. Datasource receivers can set `ManagedSigningKeyRotation` or return `ManagedRotation` in a per-app `SigningKeysResolver`. The managed verifier checks the live policy and denies formerly valid keys after expiry or retirement.

## Auto-Registration

`server.WithAutoRegister()` creates a registrar from `appsdk.Options`. Standard Extension builders declare their registration targets. Apps with only standalone Functions register the fallback `core:v1` target.

For a custom client, cache, callback, or environment URL:

```go
server.WithAutoRegister(
  server.WithAutoRegisterClient(nativeClient),
  server.WithAutoRegisterTokenManager(tokenManager),
  server.WithAutoRegisterResult(func(results []native.AutoRegisterResult) {
    // Record success/failure without logging credentials.
  }),
)
```

Registration happens after the listener starts so AppStore can immediately call discovery. Retry settings are available through `WithAutoRegisterRetry`; do not build a separate token or registration loop around the server.

## Request Context

`WithRequestContext` can attach request-scoped observability values to the Go `context.Context`. It receives the raw request body, so do not copy the body into logs or traces. Channel Function context remains `appsdk.Context` and should be trusted only after signature verification.

## WAM Static Files

The Function route does not serve WAM assets automatically. Build the React WAM separately and mount its output under `${WAM_ENDPOINT}/${name}`, for example `/resource/wam/tutorial`. See [WAM Integration](WAM.md).

## Production Checklist

- Require App ID, App Secret, and Signing Key at startup.
- Keep signature verification enabled.
- Use an HTTPS public endpoint and set timeouts at the hosting layer.
- Use shared token cache storage for multiple replicas.
- Return structured Function errors without secrets.
- Test missing/invalid signatures and discovery before installation.

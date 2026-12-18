# Hook Extension

任意の `oauth.beforeAuthorization` と `oauth.afterAuthorization` は既存の
`getHooks` で登録します。両タイプの `redirectOrigins` には canonical HTTPS origin
のみを指定し、継続だけを行う場合は空配列を使います。`OAuthFlowHookInputSchema`
の入力は `{ flowId, resumeUrl, expiresAt }`、`OAuthFlowHookResultSchema` の結果は
strict union の `{ type: "continue" } | { type: "redirect", url }` です。認証済み
ユーザーによる再開時に同じシステムフックを再実行するため、外部状態を再検証します。
before にプロバイダートークンは渡されず、after には保存済みの新しいトークンが
渡されます。後続設定中も OAuth は利用できます。権限と同意は実際のマネージャー
操作で保存し、フックは完了記録を参照します。再開の再試行、不正な origin と結果形式を
テストしてください。詳細は [Hook reference](../../../reference/typescript/extensions/hook.md#optional-oauth-flow-hooks) を参照してください。

App、command、config、widget lifecycle event または public webhook event を受け取るときに使います。
Hook metadata が参照する handler は standalone app Function で、新しい Extension Function では
ありません。

## Contract

`extension.hook.metadata.getHooks` が必須です。対応 type は `app.installed`、`app.uninstalled`、
`command.toggle`、`config.saved`、`config.deleted`、`widget.installed`、`widget.uninstalled`、
`webhook.received`、`oauth.connected`、`oauth.disconnected`、`oauth.beforeAuthorization`、
`oauth.afterAuthorization`、`userChat.opened`、
`teamChat.messageCreated` です。

Widget hook には widget name と一致する `targetId` が必要です。App、command、Config hook には
target を設定しません。Public webhook target は 1-64 文字の URL-safe identifier です。
`executionScope` の default は `app` で、32-128 文字の高 entropy `endpointToken` が必要です。
Manager scope では AppStore が installation、Channel、manager に binding した URL を発行するため、
token は指定しません。他の hook type に webhook object は使えません。
`teamChat.messageCreated` には target metadata がなく、archive されていない public TeamChat group に
commit されたすべての root/reply を、完全な Channel Message snapshot とともに渡します。App は
snapshot の `personType` と `personId` から作成者を、`rootMessageId` から thread の関連を、
`plainText` と `blocks` から content を読み、独自の eligibility rule を適用します。正確な DTO は
TypeScript reference を参照してください。

## TypeScript

`@Extension({ name: "hook", systemVersion: "v1" })` と `GetHooksOutputSchema` を使い、参照される
handler は standalone `@Func` で登録します。Public webhook rule と payload は
[TypeScript Hook reference](../../../reference/typescript/extensions/hook.md) を参照してください。
Manager scope では manager の connect Function で `context.webhooks[targetId].url` を読み、provider
に登録します。Hook definition 自体は app-level のままです。

## Go

```go
err := app.Use(hook.Extension().GetHooks(handler.GetHooks))
appsdk.MustRegister(app, "example.hook.receive", handler.Receive)
```

## 認証・信頼性

- 通常の Function request は raw body ベースの `x-signature` contract で検証します。
- App-scoped `webhook.received` には public stable `targetId`、高 entropy endpoint token、provider
  payload validation、replay protection、token rotation を適用します。
- Manager scope では signature 検証済み Function context の manager と Channel だけを信頼します。
  Provider payload、header、query parameter で execution identity を選択しません。
- 遅い処理は durable queue に渡して速く応答します。Delivery ID を deduplicate し、install、
  delete、provider event handler を idempotent にします。
- Malformed payload、replay、partial failure、retry、uninstall 時の binding revoke、app-level call
  の Channel context 不足、manager call の binding context を test します。

[Go Extension reference](../../../reference/go/EXTENSIONS.md) も参照してください。

## App lifecycle params とアンインストール時の Config

`app.installed` と `app.uninstalled` は `appId`、`channelId`、`installationId` を含む `params` を
受け取ります。再インストールすると新しい `installationId` が発行されるため、以前のインストールから
遅れて届いた `app.uninstalled` をこの値で区別します。以前の AppStore デプロイではこの値が含まれない
ため任意の値として扱い、`params` を `.strict()` で検証しないでください。

AppStore はアンインストール時にチャンネルの Config を削除します。チャンネル自身の認証情報で作成した
外部リソースを片付ける必要がある場合は、`app.uninstalled` hook に `includeConfigFields: ["apiKey"]`
で必要なフィールドを opt-in します。このフィールドは `app.uninstalled` でのみ使え、重複のない名前を
最大 32 個まで指定し、各名前は前後の空白がない 1-255 文字にします。省略するか `[]` で登録すると
opt-in しません。AppStore は単一のチャンネル Config（`configScope: "channel"` で
`supportsMultiple: true` ではないもの）の永続（non-transient）フィールドにのみこれを許可し、削除直前の
値を `context.config` で渡します。保存された値がない場合は `context.config` が含まれないため、その
場合も処理してください。AppStore のサポートがデプロイされてからこのフィールドを登録し、
`context.config` がある場合とない場合のアンインストール handler を両方テストしてください。詳細は
[アンインストール時の Config](../../../reference/typescript/extensions/hook.md#config-for-uninstall-cleanup)
を参照してください。

## Webhook の固定受付レスポンス

app scope と manager scope の両方で任意の `webhook.response` を設定できます。
必須の `statusCode`（200〜299）と `contentType`（改行を含まない有効な MIME 型）、
任意の文字列 `body`（UTF-8 で最大 64 KiB）を指定します。本文の省略は空文字列を
意味し、204 と 205 では空の本文のみ許可します。outbox 保存成功後に本文をそのまま
返しますが、アプリの処理完了を意味しません。既存のエラー応答と非同期再試行は維持されます。

登録・再登録時に `response` を省略すると、既定の 202 JSON 応答（`deliveryId`、
`status`）に戻ります。固定応答に `deliveryId` は自動挿入されませんが、内部追跡には
引き続き使用します。XML 入力は既存の `rawBodyBase64` で受け取れます。
migration と全プラットフォームサーバーのデプロイ後に新しい SDK 設定を使用してください。
XML・空の本文・設定解除は [固定応答の例](../../../reference/typescript/extensions/hook.md#fixed-acknowledgement-response) を参照してください。

## 大きな webhook 本文を参照で受け取る

アプリサーバーがリクエストサイズを制限する場合は `webhook.bodyDelivery: "reference"` を
指定します。インラインの JSON webhook は、元の本文が約 450 KB を超えるとリクエストが 1 MiB を超えます。この設定では、App Store が保管した本文を
`request.body` と `request.rawBodyBase64` の代わりに `request.bodyRef`（`size`、`sha256`、
任意の `contentType`）で送ります。保管しなかった delivery は引き続きインラインで届くため、
両方の形を処理してください。本文は `NativeFunctionClient.getWebhookBody({ targetId, deliveryId }, appToken)`
で読み、`size` と `sha256` が `bodyRef` と一致することを確認してから provider の署名を検証します。
保管した本文は受信 14 日後に削除されます。アプリのロールには既定の権限である `getWebhookBody` が
必要です。他のアプリの delivery、保管されなかった本文、保管期限切れの本文はいずれも NotFound です。
App Store の migration とサーバーを先にデプロイしてからこのオプションで再登録し、オプションを使わない
アプリは再登録不要です。インライン入力と参照入力の両方をテストしてください。
詳細は [参照受け取りのリファレンス](../../../reference/typescript/extensions/hook.md#large-bodies-by-reference) を参照してください。

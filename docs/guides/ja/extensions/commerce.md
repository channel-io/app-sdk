# Commerce 拡張

Commerce 拡張は、コマース注文の取得・クレームアクション・注文作成・商品カタログの取得を helper で登録します。取得モデルは `id` ベースの `CommerceOrder`（`CommerceOrderItem` を含む）で、アクションは結果を `ActionResult` でラップします。

## Go

```go
app := appsdk.New(appsdk.Options{AppID: appID})
err := app.Use(commerce.Extension().
  GetAppConfigs(handler.GetAppConfigs).
  GetOrders(handler.GetOrders).
  RequestCancelOrder(handler.RequestCancelOrder).
  RequestReturnOrder(handler.RequestReturnOrder).
  AcceptReturnOrder(handler.AcceptReturnOrder).
  RequestExchangeOrder(handler.RequestExchangeOrder).
  GetExchangeableItems(handler.GetExchangeableItems).
  ChangeShippingAddress(handler.ChangeShippingAddress).
  CreateOrder(handler.CreateOrder).
  GetProducts(handler.GetProducts),
)
```

対応 method:

- `extension.commerce.core.getAppConfigs`
- `extension.commerce.order.getOrders`
- `extension.commerce.order.requestCancelOrder`
- `extension.commerce.order.requestReturnOrder`
- `extension.commerce.order.acceptReturnOrder`
- `extension.commerce.order.requestExchangeOrder`
- `extension.commerce.order.getExchangeableItems`
- `extension.commerce.order.changeShippingAddress`
- `extension.commerce.order.createOrder`
- `extension.commerce.product.getProducts`

住所・決済・履行・クレームには SDK が export する値型を再利用します。

`createOrder` は未決済の新しい注文を作成します。現在は銀行振込のゲスト注文です。`createOrderOptions`
で告知します。`required`/`optional` には入力フィールド名を書き、受け付ける決済手段は
`fieldConfigs["payment.method"]` の enum `allowedValues` で告知します。`value`
は標準値（`bankTransfer`）のみとし、モール固有の名前は `label` にだけ置きます。`items`
の要素（異なる商品・オプションの行）数の上限は `fieldConfigs["items"]` の freeform `description`
で告知します。`optional` の `confirmationToken` はその欄を受け付けるという意味だけで、
確認を求める条件（例: 顧客の代わりに呼ぶ呼び出し）は `fieldConfigs["confirmationToken"]` の freeform
`description` で告知します。

確認は app 単位ではなく呼び出し単位です。確認が必要な呼び出しでだけ、最初の呼び出しは注文せず
`requiresConfirmation: true`・`reasonCode`
`CONFIRMATION_REQUIRED`・`retryable: false`・`confirmationToken`（128
文字以下）・`confirmationExpiresAt`（RFC 3339）・`summaryText` を返します。`result.success` が
`false` でも失敗ではありません。呼び出し側は capability ではなく応答の `requiresConfirmation`
で判断し、`retryable` より先に見ます。顧客が同意したら同じ入力にトークンを入れて再度呼び出し、
この呼び出しは再試行ではありません。128 文字の数え方は言語によって異なるため、トークン・キーは ASCII
で発行・受け渡しします。

`orderer` とその中の `name`・`phone` は任意です。値が来た欄はその値を使い、
空の欄（欄がない、空文字列、空白だけの値）だけを app が埋めます。
どの情報で埋めるかは `caller.type` で決めます。`user` は呼び出しコンテキスト（`context.user`）の
顧客プロフィールで、`manager` は `identifier` が会員 ID（`membership`）なら会員照会で埋めます。
それ以外の呼び出し（`system`・`app` など）では注文者を埋めません。`user` でないからといって
`manager` とみなすと、顧客を確認していない呼び出しが、
入力に書かれた会員の名前・電話番号で注文できてしまいます。
入力に書かれた ID で顧客プロフィールを照会してはいけません。
それでも名前か電話番号が空なら注文せずに `INVALID_REQUEST` で答え、`result.errorMessage`
に足りない欄の名前（`orderer.name`・`orderer.phone`）を書きます。
プロフィール・会員の照会そのものが失敗したら、空の欄とはみなさずに
`UNREACHABLE`（`retryable: true`）で答えます。

`receiver` とその中の `zipcode`・`address1` は必須で、`name`・`phone` は任意です。app は先に
`orderer` を埋め、次に `receiver` の空の名前・電話番号を注文者の名前・電話番号で埋めます。
`payment.depositorName` が空なら、埋めた後の注文者名を使います。埋めた注文者と受取人は `summaryText`
に表示し、トークンをその値に結び付けます。確認段階では、どちらの空の欄も埋め直さずに
トークンに結び付いた値を使い、違う値が来たら `CONFIRMATION_INVALID` です。

app が `createOrder` を `userAuthorization` の保護対象に入れ（path は
`identifier.type`・`identifier.value`）、チャネルがこの保護をオンにすると、ALF Task
の顧客の呼び出しでは `identifier.type`・`identifier.value` が必須です。ないか不正なら `-32602`、
本人確認ができなければ `-32801` で、app が呼ばれる前に拒否されます。会員 ID は `identifier.type` に
`membership` をそのまま入れます。AppStore は下のガイドの `memberId` と同じように確認します。
標準入力では `identifier` は任意のままです。詳しくは
[`userAuthorization` ガイド](user-authorization.md)を参照してください。

Go ビルダーは構造エラー（items なし、空の `items[].productId`、1 未満または int32 の範囲を超える数量、
`receiver.zipcode`・`receiver.address1`・`payment.method` の欠落、128 文字を超えるキー・トークン）を
handler の前に `invalidParams` で拒否し、TypeScript サーバーは同じ入力をスキーマ検証エラーとして拒否します。
未知の欄はエラーなしで捨てられます。モールの上限（`items` の要素数・欄の長さ）と未対応の組み合わせは
app の責任です。トークンを発行する前の最初の段階で検査し、
`success: false`・`INVALID_REQUEST`・`retryable: false` でリクエスト全体を拒否します。
値を切り詰めたり一部の商品だけを注文したりしてはいけません。

`order.id` は `getOrders` の `orders[].id`、注文変更 Function の `orderId` と同じ値です。
`order.payment.methods` には `createOrderOptions` で告知した標準値（`bankTransfer`）を載せ、
`getOrders` が返すモール固有の名前とは異なります。金額を読めなければ値を作らずに `order.payment`
を省き、振込口座の欄を一つでも読めなければ `order.bankAccount` をまるごと省きます。

冪等性は app が担い、範囲はチャネル（app のインストール）単位です。app
はキー・トークンの検査を通過した後、モールへの送信を始めるときに記録を作ります。
記録の単位は同じキー（確認段階では同じトークン）と、キーに関係ない同じ内容で、同じ内容とは入力から
`idempotencyKey`・`confirmationToken` を除いた残りです。
`orderer` と `receiver` の空の欄は埋めた後の値で比べます。記録はないときだけアトミックに作り、
キー（確認段階ではトークン）の記録を内容の記録より先に作ります。
記録がすでにあればその記録どおりに答えます。記録が次の呼び出しに返すのは、注文ができた、
またはできた可能性がある状態だけです: 処理中 → `IN_PROGRESS`、結果不明 → `AMBIGUOUS`、注文作成 →
再送の応答、キー・トークンが違う同じ内容の注文 → `DUPLICATE_ORDER`。
処理中ロックが切れた処理中の記録（送信中に app が落ちた場合など）は結果不明とみなし `AMBIGUOUS`
で答え、このロックは app のモール呼び出しのタイムアウトより長く取ります。同じ内容の記録のために
`IN_PROGRESS`・`AMBIGUOUS`・`DUPLICATE_ORDER` を返した呼び出しも、
自分のキー（確認段階ではトークン）で同じ答えを残し、この答えは元の呼び出しの結果とは関係なく、
自分のキー（確認段階ではトークン）の記録が終わるまで保たれ、
注文なしで人に引き継がれることがあります。この照会はトークンの期限切れ・無効の検査より先に行います。
モールに送る前に確実に失敗したら、その呼び出しが作った記録だけを消し、
次の呼び出しをトークンの期限検査も含めて最初から判定し直します。
記録に止められて返した答え（`IN_PROGRESS`・`AMBIGUOUS`・`DUPLICATE_ORDER`）はこの失敗に含みません。
処理中・結果不明・作成済みの記録は他の失敗で上書きしません。保持期間の下限はキーの記録が 24 時間、
トークンの記録が 24 時間かつトークンの期限後まで、同じ内容が 10 分です。処理中・結果不明の記録は、
処理中ロックの期限とは関係なくこの期間のあいだ止めます。

確認が必要な呼び出しでは、トークンがキーの代わりになります。app は `idempotencyKey`
の記録を作らず、誰が呼び出しても入力で受け取ったキーを応答に返します。
トークンは発行を受けた呼び出し主体（呼び出し元と、顧客とのチャットの会話）に結び付け、
トークンの記録にも残します。記録がまだない最初の送信も含め、確認段階のすべての呼び出しで、
トークンに結び付いた値を使う前、または記録どおりに答える前に照合します。
異なれば注文せず、元の `order` も載せずに `CONFIRMATION_INVALID` で答えます。

同じキーの記録は `orderer`・`receiver` を埋める前に照会します。
同じキーで再び来た呼び出しの空の欄は、埋めずに比較からも除きます。
その間にプロフィールが変わったり照会に失敗したりしても、
同じ入力で問い合わせ直した呼び出しが元の答えを受け取れるようにするためです。

キーに関係ない同じ内容の記録では、`orderer.name`・`receiver.name`・`shippingMessage`・
`payment.depositorName` だけが異なる呼び出しも同じ内容とみなせます。義務ではありません。
名前を直して送り直した呼び出しが二つ目の注文にならないようにするためで、
すでに作った注文があれば `DUPLICATE_ORDER` で答えます。
同じキーまたは同じトークンどうしで内容を比べるときは、値が来た欄なら比較の対象に含めます。

注文を作ったキー・トークンと同じキー・同じトークンで来た呼び出しにだけ、
再送の応答（`success: true`・`duplicate: true`・元の `order`）を返します。
キー・トークンが違う呼び出しが同じ内容で一致したら、元の注文の口座・金額を別の会話に出さないよう、
元の `order` を載せずに
`DUPLICATE_ORDER`（`success: false`・`duplicate: true`・`retryable: false`）で答えます。つまり
`duplicate: true` は、同じキー・トークンなら元の注文の再送、
キーに関係なく同じ内容ならすでに作った注文があるという意味です。同じキーで内容が違えば
`IDEMPOTENCY_KEY_REUSED`、同じトークンで内容が違えば記録の照会段階で `CONFIRMATION_INVALID` で、
どちらも `retryable: false` です。`IN_PROGRESS` も `retryable: false` なので、
呼び出し側は自動で再試行しません。

モールが注文を作成したら、app は `success: true` と `order` を返します。モールに送信した後の
失敗・タイムアウトはエラーを返さず、`AMBIGUOUS` の出力（`retryable: false`）を返します。
注文番号を読めなかった場合も同じです。handler の前に起きる入力の拒否（Go ビルダーの
`invalidParams`、TypeScript サーバーのスキーマ検証エラー）は注文を試みていないので、
`INVALID_REQUEST` と同じく入力を直して再度呼び出します。app
が呼ばれる前の本人確認による拒否（`-32602`・`-32801`）も同じで、
入力を直すか本人確認を終えてから再度呼び出します。ただし `IN_PROGRESS`
やタイムアウトの後に問い合わせた答えなら、先の呼び出しの結果は不明のままです。それ以外の `createOrder`
のエラー応答・タイムアウトは `AMBIGUOUS` と同様に扱い、`retryable` 欄がなければ `false` と読みます。
`IN_PROGRESS` やタイムアウトの後は、
同じキー（確認段階では同じトークン）があるときだけ少し後に再度問い合わせます。
記録が残っているあいだは再送の応答・`IN_PROGRESS`・`AMBIGUOUS`・`DUPLICATE_ORDER` が返り、
最初の試行がモールに届く前に失敗していれば最初から判定し直されます。
キーもトークンもなければ再度問い合わせず、`AMBIGUOUS` と同じくモールの管理画面で確認します。
そうして問い合わせて `CONFIRMATION_EXPIRED`・`CONFIRMATION_INVALID` が返るか、何度か問い合わせても
`IN_PROGRESS` のままなら `AMBIGUOUS` と同様に扱います。Go ビルダーは handler が空にした
`retryable`・`duplicate` を `false` で埋め（`DUPLICATE_ORDER` なら `duplicate: true`）、
`AMBIGUOUS`・`IN_PROGRESS` なら `retryable` を `false` で上書きします。TypeScript の app
にはこの補正がないため、handler が自分で設定します。

`reasonCode` は共通リストから選ぶ開いた文字列で、モール固有の事情は `result.errorMessage`
に書きます。グループごとに呼び出し側がすることは次のとおりです。

- 呼び出し・設定（`CALLER_NOT_ALLOWED`、`FEATURE_DISABLED`、`NOT_CONNECTED`、
  `NOT_CONFIGURED`）: 人に引き継ぎます。再度呼び出しても解決しません。
- 入力（`INVALID_REQUEST`）: 入力を直して再度呼び出します。
- 確認: `CONFIRMATION_REQUIRED` — 顧客の同意後にトークンを入れて呼び出します。
  `CONFIRMATION_INVALID`、`CONFIRMATION_EXPIRED` — トークンなしで最初からやり直します。ただし
  `IN_PROGRESS`・タイムアウトの後に問い合わせた答えなら、上のルールに従います。
- 待って再度（`RATE_LIMITED`、`CONFIRMATION_TOO_EARLY`、`RATE_LIMIT_UNAVAILABLE`、
  `CONFIRMATION_UNAVAILABLE`）: app が `retryable: true` と `retryAfterSeconds` を設定します。
  呼び出し側は `retryAfterSeconds`（ないか 0
  なら少し）待ってから同じ入力（確認段階では同じトークン）で再度呼び出し、`retryable` が `false`
  か何度か後も同じなら人に引き継ぎます。`retryAfterSeconds` が 0 以上の int32 範囲の整数でなければ
  TypeScript サーバーが内部エラーとして返します。
- 商品（`INVALID_PRODUCT`、`OPTION_REQUIRED`、`INVALID_VARIANT`、`OPTION_UNSUPPORTED`、
  `OUT_OF_STOCK`、`AMOUNT_MISMATCH`）: 商品・オプションを選び直します。
- 重複: `DUPLICATE_ORDER` — 再度呼び出さず、人に引き継ぐかモールの管理画面で確認します。
  `IN_PROGRESS`、`IDEMPOTENCY_KEY_REUSED` — 上の冪等性のルールに従います。
- 一時エラー（`UNREACHABLE`、`UNEXPECTED_RESPONSE`）: `retryable` が `true`
  のときだけ再度呼び出します。
- 結果不明（`AMBIGUOUS`）: 同じキーでも新しいキーでも再度呼び出さず、
  モールの管理画面で注文を確認します。

`getOrders` は注文アイテムが指すカタログ商品を `products` として一緒に返せます。形は `getProducts`
と同じ `CommerceProduct` です。`products[].id` と `orders[].items[].productId`、
`products[].variants[].id` と `items[].variantId` を突き合わせて結合します。同じ商品は一度だけ
載せます。任意フィールドなので、注文と一緒に商品を読めない app は省略します。

注文アイテムには `discountAmount` を載せられます。その行の割引合計で、`amount` × `quantity`
から差し引かれた金額です。単価ではありません（`amount` は割引前の単価です）。商品割引・商品クーポン
など、アイテムに帰属する割引だけを数えます。会員ランク・ポイント・預り金のような注文単位の割引は
含めません。アイテムの合計はふつう `payment.discountAmount` 以下ですが、キャンセル・返品の後は
上回ることがあります（返金で注文の割引は減っても、アイテムの値は元のまま残ります）。不変条件として
当てにしないでください。アイテムの値は `payment.discountAmount` にすでに含まれているので、両者を足し
ません。割引適用後の単価しか `amount` に出せない app は、割引を二重に引かないよう `discountAmount` を
省略します。割引がないと分かっているときは `0` を、アイテムの割引を app が知り得ない
ときはフィールドを省略します。

注文全体にかかる制約は注文の `claimability` に載せます。注文全体でしかキャンセルできない注文
（例: すべての品目を指定しないとキャンセルできない入金前の注文）では `claimability.partialCancelable`
を `false` にし、マネージャーに見せる理由を `nonPartialCancelableReason` に入れます。app が判定しない
場合は `partialCancelable` を空のままにします。空と `false` は意味が異なります。品目単位の制約は
引き続き `items[].claimability` に載せます。

アクションの `fieldConfigs` の `allowedValues` 項目には `descriptionRequired: true` を置けます。その値を
選ぶと対になる詳細入力が必須になるという意味です。`reason.type` なら `reason.description` です。
詳細入力が任意の値では省略します。

`getProducts` は検索ではなくカタログ取得です。`searchFilter` は `productId`（単一・複数 id）・
`state`・`createdAt` を受け取ります。受け取るキーは `getProductsOptions.fieldConfigs["searchFilter.key"]`
の enum `allowedValues` で告知し、それ以外のキーは拒否し、`name` は受け取りません。`since` には
前回の `next` を渡し、`limit` は app が既定 10・上限 50 を適用します。`allowedValues` の `value` は
フィルタキー名、`label` はそのキーを人が選ぶときに見える表示名です。

商品の `state` は `active` / `inactive` の閉じた集合です。モール固有の状態はどちらかに対応付け、対応付け
られなければ空にします。それ以外の値を載せるとフィールド単位ではなく応答全体が検証で落ちます。商品単位の
`price` は、価格を variant にだけ持つモールでは空にできます。`0` を入れずに空にすれば、消費者は
`variants[].price` を読みます。`currency` は連携（モール）の通貨で、`price` と一緒に載せます。
`productCode` と `variants[].sku` は注文の `items[].productCode`・`items[].sku` と同じ値です。
`sellerProductCode` は販売者が商品単位で自ら付けたコードで、プラットフォームが自動採番する
`productCode` とは別です。`variants[].sku` に継承されない独立した値で、商品単位の欄がないモールでは
空にします。共通の `searchFilter` キーとしては定義していません。現時点では注文の `items[]`・
`bundleItems[]` に対応するフィールドはありません。`variants[].sku` はモールの品目在庫コードのままです。
モールの sku 自体が販売者の入力値なら（Shopify）そのまま載せ、モールが sku とは別に販売者の品目コード欄を
持つ場合（Cafe24「自社品目コード」）はその値の欄がまだないため、`variants[].sku` に入れないでください。

`stockQuantity` は商品全体の販売可能な在庫数です。確認できた実数のみを設定し、不明・在庫管理なし・プロバイダーの代替値は省略します。`0` は在庫切れです。`variants[].stockQuantity` の代替ではなく、架空の variant を作成してはいけません。variant がなければ正の商品在庫を利用でき、variant がある場合はその在庫も販売可能である必要があります。商品在庫が `0` の場合は販売不可です。

`variants[].useInventory` は在庫管理の有無です。`false` なら数量の概念がないため `variants[].stockQuantity` を省略します。`variants[].availableForSale` はその品目を今販売できるかを、品目の陳列・販売設定と品切れ条件まで反映して示します。品切れ表示を使わず在庫 0 でも購入できる品目のように、数量だけでは判断できない場合を区別します。品目単位の値なので、商品単位の陳列・販売は `state` で判断し、`state` が `inactive` ならこの値に関係なく販売できません。どちらも不明なら省略します。

## TypeScript

`@Extension({ name: "commerce", systemVersion: "v1" })` と
`@channel.io/app-sdk-server` が export する canonical schema を使います。
`CommerceGetAppConfigsOutputSchema`、`CommerceGetOrdersInputSchema`/
`CommerceGetOrdersOutputSchema`、action input schema、`CommerceResultSchema`、注文作成用の
`CommerceCreateOrderInputSchema`/`CommerceCreateOrderOutputSchema` と `CommerceCreateOrderPaymentMethod`・
`CommerceCreateOrderReasonCode` 定数、商品カタログ用の
`CommerceGetProductsInputSchema`/`CommerceGetProductsOutputSchema` を使い、上の正確な
relative name で Function を登録します。

## 認証・信頼性・test

- Provider credential は Config/OAuth context から読み、WAM から受け取りません。
- App/channel token を使う前に、request の shop/order を信頼済み Function context に結びます。
- Mutation 前に provider order state を再取得し、実行不能なら明確な unsupported/failed
  `ActionResult` を返します。
- Cancel、return、exchange、return acceptance、shipping-address change、order creation に idempotency key を
  使います。
- Pagination、partial order、完了済み claim、duplicate mutation、provider timeout、permission denial、
  unsupported capability を test します。

[TypeScript Extension reference](../../../reference/typescript/EXTENSIONS.md) と
[Go Extension reference](../../../reference/go/EXTENSIONS.md) を参照してください。

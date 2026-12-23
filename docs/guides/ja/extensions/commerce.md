# Commerce 拡張

Commerce 拡張は、コマース注文の取得・クレームアクション・商品カタログの取得を helper で登録します。取得モデルは `id` ベースの `CommerceOrder`（`CommerceOrderItem` を含む）で、アクションは結果を `ActionResult` でラップします。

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
- `extension.commerce.product.getProducts`

住所・決済・履行・クレームには SDK が export する値型を再利用します。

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
`CommerceGetOrdersOutputSchema`、action input schema、`CommerceResultSchema`、商品カタログ用の
`CommerceGetProductsInputSchema`/`CommerceGetProductsOutputSchema` を使い、上の正確な
relative name で Function を登録します。

## 認証・信頼性・test

- Provider credential は Config/OAuth context から読み、WAM から受け取りません。
- App/channel token を使う前に、request の shop/order を信頼済み Function context に結びます。
- Mutation 前に provider order state を再取得し、実行不能なら明確な unsupported/failed
  `ActionResult` を返します。
- Cancel、return、exchange、return acceptance、shipping-address change に idempotency key を使います。
- Pagination、partial order、完了済み claim、duplicate mutation、provider timeout、permission denial、
  unsupported capability を test します。

[TypeScript Extension reference](../../../reference/typescript/EXTENSIONS.md) と
[Go Extension reference](../../../reference/go/EXTENSIONS.md) を参照してください。

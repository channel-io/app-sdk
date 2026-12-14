# Commerce 확장

Commerce 확장은 커머스 주문 조회·클레임 액션·주문 생성·상품 카탈로그 조회를 helper로 등록합니다. 조회 모델은 `id` 기반 `CommerceOrder`(`CommerceOrderItem` 포함)이며, 액션은 결과를 `ActionResult`로 감쌉니다.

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

지원 method:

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

주소·결제·이행·클레임에는 SDK가 export하는 값 타입을 재사용합니다.

`createOrder`는 미결제 새 주문을 만듭니다 — 지금은 무통장 입금 비회원 주문입니다. `createOrderOptions`로
광고합니다. `required`/`optional`에는 입력 필드명을 적고, 받는 결제 수단은
`fieldConfigs["payment.method"]`의 enum `allowedValues`로 알립니다. `value`는 표준 값(`bankTransfer`)만
쓰고 빌더 원문 이름은 `label`에만 둡니다. 한 주문에 담을 수 있는 상품 수 상한은
`fieldConfigs["items"]`의 freeform `description`으로 알립니다. 고객 확인이 필요한 앱은 `optional`에
`confirmationToken`을 넣습니다. 첫 호출은 주문하지 않고 `reasonCode` `CONFIRMATION_REQUIRED`와 함께
`requiresConfirmation: true`·`confirmationToken`(128자 이하)·`confirmationExpiresAt`(RFC 3339)·
`summaryText`를 돌려줍니다. `result.success`가 `false`여도 실패가 아니며, 고객이 동의하면 호출자는 같은
입력에 토큰을 넣어 다시 부릅니다.

SDK는 구조 오류 — items 없음, 수량 1 미만, 주문자·수령인·결제 수단 필수 칸 누락, 128자를 넘는 키·토큰 —
를 핸들러 전에 `invalidParams`로 거절하고, 모르는 칸은 오류 없이 버립니다. 빌더 상한(상품 수·칸 길이)과
지원하지 않는 조합은 앱 몫입니다. 토큰을 발급하기 전 첫 단계에서 검사하고 `success: false`·
`INVALID_REQUEST`·`retryable: false`로 요청 전체를 거절합니다. 값을 자르거나 일부 상품만 주문하지 않습니다.

`reasonCode`는 공용 목록에서 고르는 열린 문자열입니다: `CALLER_NOT_ALLOWED`, `FEATURE_DISABLED`,
`NOT_CONNECTED`, `NOT_CONFIGURED`(호출·설정), `INVALID_REQUEST`(입력), `CONFIRMATION_REQUIRED`,
`CONFIRMATION_INVALID`, `CONFIRMATION_EXPIRED`, `CONFIRMATION_TOO_EARLY`, `CONFIRMATION_UNAVAILABLE`(확인),
`RATE_LIMITED`(`retryAfterSeconds`와 함께), `RATE_LIMIT_UNAVAILABLE`, `INVALID_PRODUCT`, `OPTION_REQUIRED`,
`INVALID_VARIANT`, `OPTION_UNSUPPORTED`, `OUT_OF_STOCK`, `AMOUNT_MISMATCH`(상품), `DUPLICATE_ORDER`,
`IN_PROGRESS`, `IDEMPOTENCY_KEY_REUSED`(중복), `UNREACHABLE`, `UNEXPECTED_RESPONSE`(일시 오류),
`AMBIGUOUS`. 빌더 고유 사정은 `result.errorMessage`에 씁니다. 호출자는 재시도 여부를 `retryable`만 보고
정하며, Go 빌더는 핸들러가 비워 둔 `retryable`·`duplicate`를 `false`로 채웁니다. `AMBIGUOUS`는 주문이
생겼을 수 있다는 뜻이라 `retryable: false`이고, 호출자는 몰 관리자 화면을 확인한 뒤 다시 시도합니다. 제출
뒤 주문번호를 읽지 못하면 이 코드를 돌려줍니다. 금액을 읽지 못하면 값을 지어내지 말고 `order.payment`를
뺍니다.

`getOrders`는 주문 아이템이 가리키는 카탈로그 상품을 `products`로 함께 돌려줄 수 있습니다. 모양은
`getProducts`와 같은 `CommerceProduct`입니다. `products[].id`와 `orders[].items[].productId`,
`products[].variants[].id`와 `items[].variantId`를 맞춰 조인합니다. 같은 상품은 한 번만 싣습니다. 선택
필드이므로 주문과 함께 상품을 읽지 못하는 앱은 생략합니다.

`getProducts`는 검색이 아니라 카탈로그 조회입니다. `searchFilter`는 `productId`(단건·복수 id)·
`state`·`createdAt`을 받습니다. 받는 키는 `getProductsOptions.fieldConfigs["searchFilter.key"]`의
enum `allowedValues`로 광고하고, 그 밖의 키는 거부하며 `name`은 받지 않습니다. `since`에는 이전
응답의 `next`를 넣고, `limit`은 앱이 기본 10·상한 50으로 둡니다. `allowedValues`의 `value`는 필터 키
이름, `label`은 그 키를 사람이 고를 때 보이는 표시 이름입니다.

상품 `state`는 `active`/`inactive` 닫힌 집합입니다. 몰 고유 상태는 둘 중 하나로 매핑하고, 매핑할 수 없으면
비웁니다. 그 밖의 값을 실으면 필드 하나가 아니라 응답 전체가 검증에서 떨어집니다. 상품 단위 `price`는
가격을 variant에만 두는 몰에서는 비울 수 있습니다. `0`을 넣지 말고 비우면 소비자가 `variants[].price`를
읽습니다. `currency`는 연동(몰)의 통화이며 `price`와 함께 싣습니다. `productCode`와 `variants[].sku`는
주문의 `items[].productCode`·`items[].sku`와 같은 값입니다. `sellerProductCode`는 판매자가 상품 단위로
직접 매긴 코드로, 플랫폼이 자동 부여하는 `productCode`와 다릅니다. `variants[].sku`로 상속되지 않는
별개 값이며, 상품 단위 자리가 없는 몰에서는 비웁니다. 공통 `searchFilter` 키로는 정의하지 않았습니다. 지금
버전에서는 주문의 `items[]`·`bundleItems[]`에 대응 필드가 없습니다. `variants[].sku`는 몰의 품목 재고 코드
그대로입니다 — 몰의 sku 자체가 판매자 입력값이면(Shopify) 그대로 싣고, 몰이 sku와 별도로 판매자 품목 코드
입력란을 두는 경우(카페24 "자체 품목코드")에는 그 값의 자리가 아직 없으므로 `variants[].sku`에 넣지 않습니다.

`stockQuantity`는 상품 전체의 판매 가능한 재고 수량입니다. 실제 수량을 확인한 경우에만 싣고, 알 수 없거나 재고를 관리하지 않으면 비웁니다. 공급자가 임의로 채운 값도 제외합니다. `0`은 품절입니다. 옵션 재고를 대신하거나 가상의 variant를 만드는 필드가 아닙니다. variant가 없으면 양수인 상품 재고로 판매 가능 여부를 판단할 수 있고, variant가 있으면 옵션 재고도 판매 가능해야 합니다. 상품 재고가 `0`이면 판매 불가입니다.

`variants[].useInventory`는 재고 관리 여부입니다. `false`면 수량 개념이 없으므로 `variants[].stockQuantity`를 비웁니다. `variants[].availableForSale`은 그 품목을 지금 팔 수 있는지를 품목 진열·판매 여부와 품절 조건까지 반영해 알려 줍니다. 품절표시를 쓰지 않아 0개여도 팔 수 있는 품목처럼 수량만으로는 알 수 없는 경우를 구별합니다. 품목 단위 값이므로 상품 단위 진열·판매는 `state`로 판단하며, `state`가 `inactive`면 이 값과 상관없이 판매할 수 없습니다. 두 필드 모두 알 수 없으면 비웁니다.

## TypeScript

`@Extension({ name: "commerce", systemVersion: "v1" })`과
`@channel.io/app-sdk-server`가 export하는 canonical schema를 사용합니다.
`CommerceGetAppConfigsOutputSchema`, `CommerceGetOrdersInputSchema`/
`CommerceGetOrdersOutputSchema`, action input schema, `CommerceResultSchema`, 주문 생성용
`CommerceCreateOrderInputSchema`/`CommerceCreateOrderOutputSchema`와 `CommercePaymentMethod`·
`CommerceCreateOrderReasonCode` 상수, 상품 카탈로그용
`CommerceGetProductsInputSchema`/`CommerceGetProductsOutputSchema`를 사용하고 위 목록의 정확한
relative name으로 Function을 등록합니다.

## 인증·신뢰성·테스트

- Provider credential은 Config 또는 OAuth context에서 읽고 WAM에서 받지 않습니다.
- App/channel token을 사용하기 전에 요청 shop/order를 신뢰할 수 있는 Function context에 연결합니다.
- Mutation 전에 provider order 상태를 다시 조회하고 실행할 수 없으면 명시적인 unsupported 또는
  failed `ActionResult`를 반환합니다.
- 취소·반품·교환·반품 승인·배송지 변경에 idempotency key를 사용합니다.
- Pagination, partial order, 완료된 claim, duplicate mutation, provider timeout, permission denial,
  unsupported capability를 테스트합니다.

[TypeScript Extension 레퍼런스](../../../reference/typescript/EXTENSIONS.md)와
[Go Extension 레퍼런스](../../../reference/go/EXTENSIONS.md)를 확인하세요.

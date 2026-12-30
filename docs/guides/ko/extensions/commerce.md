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

`createOrder`는 미결제 새 주문을 만듭니다 — 지금은 무통장 입금 비회원 주문입니다.
`createOrderOptions`로 광고합니다. `required`/`optional`에는 입력 필드명을 적고, 받는 결제 수단은
`fieldConfigs["payment.method"]`의 enum `allowedValues`로 알립니다. `value`는 표준
값(`bankTransfer`)만 쓰고 몰 원문 이름은 `label`에만 둡니다. `items` 원소(서로 다른 상품·옵션 줄) 수
상한은 `fieldConfigs["items"]`의 freeform `description`으로 알립니다. `optional`의
`confirmationToken`은 그 칸을 받는다는 뜻일 뿐이며, 확인을 요구하는 조건(예: 고객 대신 부르는
호출)은 `fieldConfigs["confirmationToken"]`의 freeform `description`으로 알립니다.

확인은 앱 단위가 아니라 호출 단위입니다. 확인이 필요한 호출에서만 첫 호출이 주문하지 않고
`requiresConfirmation: true`·`reasonCode`
`CONFIRMATION_REQUIRED`·`retryable: false`·`confirmationToken`(128자
이하)·`confirmationExpiresAt`(RFC 3339)·`summaryText`를 돌려줍니다. `result.success`가 `false`여도
실패가 아닙니다. 호출자는 능력이 아니라 응답의 `requiresConfirmation`으로 판단하고 `retryable`보다
먼저 봅니다. 고객이 동의하면 같은 입력에 토큰을 넣어 다시 부르며, 이 호출은 재시도가 아닙니다.
128자를 세는 단위가 언어마다 다르므로 토큰·키는 ASCII로 발급·전달합니다.

`orderer`와 그 안의 `name`·`phone`은 선택입니다. 값이 온 칸은 그 값을 쓰고, 빈 칸(칸이 없거나 빈
문자열이거나 공백뿐인 값)만 앱이 채웁니다. 무엇으로 채울지는 `caller.type`으로 정합니다. `user`는
호출 맥락(`context.user`)의 고객 프로필로, `manager`는 `identifier`가 회원 ID(`membership`)면 회원
조회로 채웁니다. 그 밖의 호출(`system`·`app` 등)은 주문자를 채우지 않습니다. `user`가 아니라고
`manager`로 보면, 고객이 확인되지 않은 호출이 입력에 적힌 회원의 이름·전화로 주문할 수 있습니다.
입력에 적힌 ID로 고객 프로필을 조회하지 않습니다. 그래도 이름이나 전화가 비면 주문하지 않고
`INVALID_REQUEST`로 답하며 `result.errorMessage`에 빠진 칸 이름(`orderer.name`·`orderer.phone`)을
적습니다. 프로필·회원 조회 자체가 실패하면 빈 칸으로 보지 않고 `UNREACHABLE`(`retryable: true`)로
답합니다.

`receiver`와 그 안의 `zipcode`·`address1`은 필수이고 `name`·`phone`은 선택입니다. 앱은 `orderer`를
먼저 채운 뒤, `receiver`의 빈 이름·전화를 주문자 이름·전화로 채웁니다. `payment.depositorName`이
비면 채운 뒤의 주문자 이름을 씁니다. 채운 주문자와 수령인은 `summaryText`에 보여 주고 토큰을 그 값에
묶습니다. 확인 단계에서 두 곳의 빈 칸은 다시 채우지 않고 토큰에 묶인 값을 쓰며, 다른 값이 오면
`CONFIRMATION_INVALID`입니다.

앱이 `createOrder`를 `userAuthorization` 보호 목록에 넣고(경로 `identifier.type`·`identifier.value`)
채널이 이 보호를 켜면, ALF Task의 고객 호출에는 `identifier.type`·`identifier.value`가 필수입니다.
없거나 잘못되면 `-32602`, 본인 확인이 안 되면 `-32801`로 앱이 불리기 전에 거절됩니다. 회원 ID는
`identifier.type`에 `membership`을 그대로 넣으며, AppStore가 아래 가이드의 `memberId`와 같게
확인합니다. 표준 입력에서 `identifier`는 선택 그대로입니다. 자세한 내용은 [`userAuthorization`
가이드](user-authorization.md)를 봅니다.

Go 빌더는 구조 오류 — items 없음, 빈 `items[].productId`, 1 미만이거나 int32 범위를 넘는 수량,
`receiver.zipcode`·`receiver.address1`·`payment.method` 누락, 128자를 넘는 키·토큰 — 를 핸들러 전에
`invalidParams`로 거절하고, TypeScript 서버는 같은 입력을 스키마 검증 오류로 거절합니다. 모르는 칸은
오류 없이 버려집니다. 몰 상한(`items` 원소 수·칸 길이)과 지원하지 않는 조합은 앱 몫입니다. 토큰을
발급하기 전 첫 단계에서 검사하고 `success: false`·`INVALID_REQUEST`·`retryable: false`로 요청 전체를
거절합니다. 값을 자르거나 일부 상품만 주문하지 않습니다.

`order.id`는 `getOrders`의 `orders[].id`, 주문 변경 함수의 `orderId`와 같은 값입니다.
`order.payment.methods`에는 `createOrderOptions`가 알린 표준 값(`bankTransfer`)을 실으며,
`getOrders`가 돌려주는 몰 원문 이름과 다릅니다. 금액을 읽지 못하면 값을 지어내지 말고
`order.payment`를 빼고, 입금 계좌 칸을 하나라도 읽지 못하면 `order.bankAccount`를 통째로 뺍니다.

멱등은 앱이 책임지며 범위는 채널(앱 설치) 단위입니다. 앱은 키·토큰 검사를 통과한 뒤 몰에 제출을
시작할 때 기록을 만듭니다. 기록 단위는 같은 키(확인 단계는 같은 토큰), 그리고 키와 상관없는 같은
내용이며, 같은 내용은 입력에서 `idempotencyKey`·`confirmationToken`을 뺀 나머지입니다. `orderer`와
`receiver`의 빈 칸은 채운 뒤의 값으로 비교합니다. 기록은 없을 때만 원자적으로 만들되 키(확인 단계는
토큰) 기록을 내용 기록보다 먼저 만들고, 이미 있으면 그 기록대로 답합니다. 기록이 다음 호출에
돌려주는 것은 주문이 생겼거나 생겼을 수 있는 상태뿐입니다: 처리 중 → `IN_PROGRESS`, 결과 미상 →
`AMBIGUOUS`, 주문 생성 → 재전송 응답, 키·토큰이 다른 같은 내용의 주문 → `DUPLICATE_ORDER`. 처리 중
잠금이 끝난 처리 중 기록(제출 중 앱이 죽은 경우 등)은 결과 미상으로 보고 `AMBIGUOUS`로 답하며, 이
잠금은 앱의 몰 호출 제한 시간보다 길게 잡습니다. 같은 내용 기록 때문에
`IN_PROGRESS`·`AMBIGUOUS`·`DUPLICATE_ORDER`를 준 호출도 자기 키(확인 단계는 토큰)로 같은 답을
남기고, 이 답은 원래 호출의 결과와 상관없이 자기 키(확인 단계는 토큰) 기록이 끝날 때까지
유지됩니다(주문 없이 사람에게 넘어갈 수 있습니다). 이 조회는 토큰의 만료·무효 검사보다 먼저 합니다.
몰에 보내기 전에 확실히 실패하면 그 호출이 만든 기록만 지워, 다음 호출을 토큰 만료 검사까지 포함해
처음부터 다시 판정합니다. 기록에 막혀 낸 답(`IN_PROGRESS`·`AMBIGUOUS`·`DUPLICATE_ORDER`)은 이 실패에
들지 않습니다. 처리 중·결과 미상·생성 기록은 다른 실패가 덮어쓰지 않습니다. 보관 하한은 키 기록
24시간, 토큰 기록 24시간이면서 토큰 만료 이후까지, 같은 내용 10분입니다. 처리 중·결과 미상 기록은
처리 중 잠금 만료와 상관없이 이 기간 동안 막습니다.

확인이 필요한 호출에서는 토큰이 키를 대신합니다. 앱은 `idempotencyKey`로 기록을 만들지 않으며, 누가
불렀든 입력에 온 키를 응답에 되돌립니다. 토큰은 발급받은 호출 주체(호출자와 상담 대화)에 묶고, 토큰
기록에도 함께 남깁니다. 기록이 없는 첫 제출을 포함해 확인 단계의 모든 호출에서, 토큰에 묶인 값을
쓰거나 기록대로 답하기 전에 먼저 대조합니다. 다르면 주문하지 않고, 원래 `order`도 싣지 않고
`CONFIRMATION_INVALID`로 답합니다.

같은 키의 기록은 `orderer`·`receiver`를 채우기 전에 조회합니다. 같은 키로 다시 온 호출의 빈 칸은
채우지 않고 비교에서도 뺍니다. 그 사이 프로필이 바뀌었거나 조회가 실패해도, 같은 입력으로 다시 물은
호출이 원래 답을 받게 하려는 것입니다.

키와 상관없는 같은 내용 기록에서는 `orderer.name`·`receiver.name`·`shippingMessage`·
`payment.depositorName`만 다른 호출도 같은 내용으로 볼 수 있습니다. 의무는 아닙니다. 이름을 고쳐 다시
보낸 호출이 두 번째 주문이 되지 않게 하려는 것이며, 이미 만든 주문이 있으면 `DUPLICATE_ORDER`로
답합니다. 같은 키나 같은 토큰끼리 내용을 비교할 때는 값이 온 칸이면 빼지 않습니다.

주문을 만든 키·토큰과 같은 키·같은 토큰으로 온 호출에만 재전송
응답(`success: true`·`duplicate: true`·원래 `order`)을 돌려줍니다. 키·토큰이 다른 호출이 같은
내용으로 맞으면, 원래 주문의 계좌·금액을 다른 대화에 내보내지 않도록 원래 `order`를 싣지 않고
`DUPLICATE_ORDER`(`success: false`·`duplicate: true`·`retryable: false`)로 답합니다. 그래서
`duplicate: true`는 같은 키·토큰이면 원래 주문의 재전송, 키와 상관없이 같은 내용이면 이미 만든
주문이 있다는 뜻입니다. 같은 키에 다른 내용이면 `IDEMPOTENCY_KEY_REUSED`, 같은 토큰에 다른 내용이면
기록 조회 단계에서 `CONFIRMATION_INVALID`이며 둘 다 `retryable: false`입니다. `IN_PROGRESS`도
`retryable: false`라 호출자는 자동 재시도하지 않습니다.

몰이 주문을 만들면 앱은 `success: true`와 `order`를 돌려줍니다. 몰에 제출한 뒤의 실패·타임아웃은
오류로 반환하지 않고 `AMBIGUOUS` 출력(`retryable: false`)으로 내립니다. 주문번호를 읽지 못한 경우도
같습니다. 핸들러 전에 나는 입력 거절(Go 빌더의 `invalidParams`, TypeScript 서버의 스키마 검증
오류)은 주문을 시도하지 않은 것이라 `INVALID_REQUEST`처럼 입력을 고쳐 다시 부릅니다. 앱이 불리기
전의 본인 확인 거절(`-32602`·`-32801`)도 같아, 입력을 고치거나 본인 확인을 마친 뒤 다시 부릅니다.
단, `IN_PROGRESS`나 타임아웃 뒤에 다시 물은 답이면 앞선 호출의 결과는 여전히 알 수 없습니다. 그 밖의
`createOrder` 오류 응답·타임아웃은 `AMBIGUOUS`처럼 다루고, `retryable` 칸이 없으면 `false`로
읽습니다. `IN_PROGRESS`나 타임아웃 뒤에는 같은 키(확인 단계는 같은 토큰)가 있을 때만 잠시 뒤 다시
묻습니다. 기록이 남아 있는 동안은 재전송 응답·`IN_PROGRESS`·`AMBIGUOUS`·`DUPLICATE_ORDER`가 오고, 첫
시도가 몰에 닿기 전에 실패했다면 처음부터 다시 판정됩니다. 키도 토큰도 없으면 다시 묻지 않고
`AMBIGUOUS`처럼 몰 관리자 화면에서 확인합니다. 그렇게 다시 물었는데
`CONFIRMATION_EXPIRED`·`CONFIRMATION_INVALID`가 오거나, 몇 번 다시 물어도 `IN_PROGRESS`가 같으면
`AMBIGUOUS`처럼 다룹니다. Go 빌더는 핸들러가 비워 둔 `retryable`·`duplicate`를 `false`로
채우고(`DUPLICATE_ORDER`면 `duplicate: true`), `AMBIGUOUS`·`IN_PROGRESS`면 `retryable`을 `false`로
덮어씁니다. TypeScript 앱에는 이 보정이 없으므로 핸들러가 직접 둡니다.

`reasonCode`는 공용 목록에서 고르는 열린 문자열이며, 몰 고유 사정은 `result.errorMessage`에 씁니다.
묶음별로 호출자가 할 일은 다음과 같습니다.

- 호출·설정(`CALLER_NOT_ALLOWED`, `FEATURE_DISABLED`, `NOT_CONNECTED`, `NOT_CONFIGURED`): 사람에게
  넘깁니다. 다시 불러도 소용없습니다.
- 입력(`INVALID_REQUEST`): 입력을 고쳐 다시 부릅니다.
- 확인: `CONFIRMATION_REQUIRED` — 고객 동의 뒤 토큰을 넣어 부릅니다. `CONFIRMATION_INVALID`,
  `CONFIRMATION_EXPIRED` — 토큰 없이 처음부터 다시 합니다(`IN_PROGRESS`·타임아웃 뒤 다시 물은 답이면
  위 규칙대로).
- 기다렸다 다시(`RATE_LIMITED`, `CONFIRMATION_TOO_EARLY`, `RATE_LIMIT_UNAVAILABLE`,
  `CONFIRMATION_UNAVAILABLE`): 앱이 `retryable: true`와 `retryAfterSeconds`를 둡니다. 호출자는
  `retryAfterSeconds`(없거나 0이면 잠시) 뒤 같은 입력(확인 단계는 같은 토큰)으로 다시 부르고,
  `retryable`이 `false`거나 몇 번 뒤에도 같으면 사람에게 넘깁니다. `retryAfterSeconds`가 0 이상
  int32 범위 정수가 아니면 TypeScript 서버가 내부 오류로 내립니다.
- 상품(`INVALID_PRODUCT`, `OPTION_REQUIRED`, `INVALID_VARIANT`, `OPTION_UNSUPPORTED`,
  `OUT_OF_STOCK`, `AMOUNT_MISMATCH`): 상품·옵션을 다시 고릅니다.
- 중복: `DUPLICATE_ORDER` — 다시 부르지 않고 사람에게 넘기거나 몰 관리자 화면에서 확인합니다.
  `IN_PROGRESS`, `IDEMPOTENCY_KEY_REUSED` — 위 멱등 규칙대로 합니다.
- 일시 오류(`UNREACHABLE`, `UNEXPECTED_RESPONSE`): `retryable`이 `true`일 때만 다시 부릅니다.
- 결과 미상(`AMBIGUOUS`): 같은 키든 새 키든 다시 부르지 않고 몰 관리자 화면에서 주문을 확인합니다.

`getOrders`는 주문 아이템이 가리키는 카탈로그 상품을 `products`로 함께 돌려줄 수 있습니다. 모양은
`getProducts`와 같은 `CommerceProduct`입니다. `products[].id`와 `orders[].items[].productId`,
`products[].variants[].id`와 `items[].variantId`를 맞춰 조인합니다. 같은 상품은 한 번만 싣습니다. 선택
필드이므로 주문과 함께 상품을 읽지 못하는 앱은 생략합니다.

주문 아이템은 `discountAmount`를 실을 수 있습니다. 그 줄의 할인 총액으로, `amount` × `quantity`에서
빠진 금액입니다. 단가가 아닙니다(`amount`는 할인 전 단가입니다). 상품 할인·상품 쿠폰처럼 아이템에
귀속되는 할인만 셉니다. 회원 등급·적립금·예치금 같은 주문 단위 할인은 뺍니다. 아이템 합계는 보통
`payment.discountAmount` 이하지만 취소·반품 뒤에는 넘을 수 있습니다(환불로 주문 할인은 줄어도 품목
값은 원래대로 남습니다). 불변식으로 기대하지 마세요. 아이템 값은 `payment.discountAmount`에 이미
포함돼 있으므로 둘을 더하지 않습니다. 할인 적용 단가만 `amount`로 낼 수 있는 앱은 할인을 두 번 빼지
않도록 `discountAmount`를 생략합니다. 할인이 없다고 확정되면 `0`을 넣고, 앱이 아이템
할인을 알 수 없으면 필드를 생략합니다.

주문 전체에 걸리는 제약은 주문의 `claimability`로 싣습니다. 주문 전체로만 취소할 수 있는
주문(예: 모든 품목을 요청해야 취소되는 입금 전 주문)이면 `claimability.partialCancelable`을 `false`로
두고, 매니저에게 보일 사유를 `nonPartialCancelableReason`에 넣습니다. 앱이 판정하지 않으면
`partialCancelable`을 비워 둡니다. 비어 있는 것과 `false`는 뜻이 다릅니다. 품목 단위 제약은 계속
`items[].claimability`에 싣습니다.

액션 `fieldConfigs`의 `allowedValues` 항목에는 `descriptionRequired: true`를 둘 수 있습니다. 그 값을
고르면 짝이 되는 상세 입력이 필수라는 뜻입니다. `reason.type`이면 `reason.description`입니다. 상세
입력이 선택인 값에서는 생략합니다.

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
`CommerceCreateOrderInputSchema`/`CommerceCreateOrderOutputSchema`와 `CommerceCreateOrderPaymentMethod`·
`CommerceCreateOrderReasonCode` 상수, 상품 카탈로그용
`CommerceGetProductsInputSchema`/`CommerceGetProductsOutputSchema`를 사용하고 위 목록의 정확한
relative name으로 Function을 등록합니다.

## 인증·신뢰성·테스트

- Provider credential은 Config 또는 OAuth context에서 읽고 WAM에서 받지 않습니다.
- App/channel token을 사용하기 전에 요청 shop/order를 신뢰할 수 있는 Function context에 연결합니다.
- Mutation 전에 provider order 상태를 다시 조회하고 실행할 수 없으면 명시적인 unsupported 또는
  failed `ActionResult`를 반환합니다.
- 취소·반품·교환·반품 승인·배송지 변경·주문 생성에 idempotency key를 사용합니다.
- Pagination, partial order, 완료된 claim, duplicate mutation, provider timeout, permission denial,
  unsupported capability를 테스트합니다.

[TypeScript Extension 레퍼런스](../../../reference/typescript/EXTENSIONS.md)와
[Go Extension 레퍼런스](../../../reference/go/EXTENSIONS.md)를 확인하세요.

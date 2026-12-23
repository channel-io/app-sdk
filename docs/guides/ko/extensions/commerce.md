# Commerce 확장

Commerce 확장은 커머스 주문 조회·클레임 액션·상품 카탈로그 조회를 helper로 등록합니다. 조회 모델은 `id` 기반 `CommerceOrder`(`CommerceOrderItem` 포함)이며, 액션은 결과를 `ActionResult`로 감쌉니다.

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

지원 method:

- `extension.commerce.core.getAppConfigs`
- `extension.commerce.order.getOrders`
- `extension.commerce.order.requestCancelOrder`
- `extension.commerce.order.requestReturnOrder`
- `extension.commerce.order.acceptReturnOrder`
- `extension.commerce.order.requestExchangeOrder`
- `extension.commerce.order.getExchangeableItems`
- `extension.commerce.order.changeShippingAddress`
- `extension.commerce.product.getProducts`

주소·결제·이행·클레임에는 SDK가 export하는 값 타입을 재사용합니다.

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
`CommerceGetOrdersOutputSchema`, action input schema, `CommerceResultSchema`, 상품 카탈로그용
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

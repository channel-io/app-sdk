import { z } from "zod";
import type {
  CommerceSearchProductInput as ProtoCommerceSearchProductInput,
  CommerceSearchProductOption as ProtoCommerceSearchProductOption,
  CommerceSearchProductOutput as ProtoCommerceSearchProductOutput,
  CommerceSearchProduct as ProtoCommerceSearchProduct,
  CommerceSearchProductImage as ProtoCommerceSearchProductImage,
  CommerceSearchProductVariant as ProtoCommerceSearchProductVariant,
  CommerceActionResult as ProtoCommerceActionResult,
  CommerceAppCapabilities as ProtoCommerceAppCapabilities,
  CommerceCancelOrderInput as ProtoCommerceCancelOrderInput,
  CommerceChangeShippingAddressInput as ProtoCommerceChangeShippingAddressInput,
  CommerceCreateOrderInput as ProtoCommerceCreateOrderInput,
  CommerceCreateOrderItem as ProtoCommerceCreateOrderItem,
  CommerceCreateOrderOrderer as ProtoCommerceCreateOrderOrderer,
  CommerceCreateOrderOutput as ProtoCommerceCreateOrderOutput,
  CommerceCreateOrderPayment as ProtoCommerceCreateOrderPayment,
  CommerceCreateOrderReceiver as ProtoCommerceCreateOrderReceiver,
  CommerceCreatedOrder as ProtoCommerceCreatedOrder,
  CommerceExchangeOrderInput as ProtoCommerceExchangeOrderInput,
  CommerceGetAppConfigsOutput as ProtoCommerceGetAppConfigsOutput,
  CommerceGetExchangeableItemsInput as ProtoCommerceGetExchangeableItemsInput,
  CommerceGetExchangeableItemsOutput as ProtoCommerceGetExchangeableItemsOutput,
  CommerceExchangeableItem as ProtoCommerceExchangeableItem,
  CommerceExchangeableVariant as ProtoCommerceExchangeableVariant,
  CommerceOrderBundleItem as ProtoCommerceOrderBundleItem,
  CommerceOrderClaimability as ProtoCommerceOrderClaimability,
  CommerceVariantOption as ProtoCommerceVariantOption,
  CommerceGetOrdersInput as ProtoCommerceGetOrdersInput,
  CommerceGetOrdersOutput as ProtoCommerceGetOrdersOutput,
  CommerceGetProductsInput as ProtoCommerceGetProductsInput,
  CommerceGetProductsOutput as ProtoCommerceGetProductsOutput,
  CommerceProduct as ProtoCommerceProduct,
  CommerceProductVariant as ProtoCommerceProductVariant,
  CommerceIdentifier as ProtoCommerceIdentifier,
  CommerceOrder as ProtoCommerceOrder,
  CommerceOrderItem as ProtoCommerceOrderItem,
  CommerceAcceptReturnOrderInput as ProtoCommerceAcceptReturnOrderInput,
  CommerceReturnOrderInput as ProtoCommerceReturnOrderInput,
} from "../gen/channel/app/sdk/v1/extension.js";
import {
  AddressSchema,
  BankAccountSchema,
  BuyerSchema,
  ClaimReasonSchema,
  ClaimSchema,
  ClaimabilitySchema,
  DefectInfoSchema,
  FulfillmentSchema,
  OperationOptionsSchema,
  MetafieldSchema,
  OrderAttributeSchema,
  OrderClaimItemSchema,
  OrderExchangeItemSchema,
  PaymentSchema,
  ShippingLineSchema,
  TaxLineSchema,
  TransactionSchema,
} from "./order.js";

type ProtoBacked<T, Proto> = T & Proto;

// commerce = order 재설계: buyer 추가, createdAt→orderedAt, 액션 result 래핑.
// 변경 없는 값 타입(Buyer/Address/Payment/Fulfillment/Claim/Claimability)은 order 스키마 재사용.

// 세트(번들) 상품의 구성품 한 줄. CommerceOrderItem 의 부분집합이라 규약이 같다.
export const CommerceOrderBundleItemSchema = z.object({
  productId: z.string().optional(),
  variantId: z.string().optional(),
  name: z.string().optional(),
  sku: z.string().optional(),
  option: z.string().optional(),
  quantity: z.number().optional(),
  amount: z.number().optional(),
  optionAmount: z.number().optional(),
  supplierId: z.string().optional(),
  // 상위 항목의 productCode 와 같은 뜻(품목 단위 sku 와 다른 축). 판매자가 직접 매긴 상품 단위 자체 코드는 이 자리에도
  // sku 에도 넣지 않는다 — 상품 단위 자리는 CommerceProduct.sellerProductCode 이고, 구성품 쪽 자리는 지금 계약에 없다.
  productCode: z.string().optional(),
});
export type CommerceOrderBundleItem = ProtoBacked<
  z.infer<typeof CommerceOrderBundleItemSchema>,
  ProtoCommerceOrderBundleItem
>;

export const CommerceOrderItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  imageUrl: z.string().optional(),
  // 할인 전 단가. 할인 적용 단가만 낼 수 있는 앱은 그 값을 넣되 discountAmount 는 생략한다.
  amount: z.number(),
  quantity: z.number(),
  option: z.string().optional(),
  productId: z.string().optional(),
  variantId: z.string().optional(),
  state: z.string(),
  shippedAt: z.number().optional(),
  deliveredAt: z.number().optional(),
  estimatedShipDate: z.number().optional(),
  // proto3 message 필드라 암묵적 presence 를 갖는다 — 앱이 채우지 않으면 protojson 이 키를
  // 통째로 지운다. 안쪽 bool 네 개를 required 에서 뺀 것(V236)과 같은 이유가 한 단계 위에도
  // 그대로 적용된다: claimability 를 아예 계산하지 않는 몰의 정상 응답이 필수 선언 때문에
  // 검증에서 걸린다.
  claimability: ClaimabilitySchema.optional(),
  sku: z.string().optional(),
  // 0(전량 출하됨)과 미제공은 다른 뜻이라 optional 이다.
  unfulfilledQuantity: z.number().optional(),
  requiresShipping: z.boolean().optional(),
  // 정기구독 주문일 때만 채워진다.
  sellingPlanName: z.string().optional(),
  sellingPlanId: z.string().optional(),
  customAttributes: z.array(OrderAttributeSchema).optional(),
  taxLines: z.array(TaxLineSchema).optional(),
  // state 는 몰마다 다른 상태를 공통 값으로 정규화한 것이라, 몰 고유 상태로 분기해야 하는
  // 태스크는 원문이 필요하다. statusCode 는 진행 상태 코드, statusText 는 그 표시 문구다.
  statusCode: z.string().optional(),
  statusText: z.string().optional(),
  // 클레임 성격(정상·취소·반품·교환) 코드. 진행 상태와 축이 다르다.
  claimStatusCode: z.string().optional(),
  // 상품 공급사. 위탁·입점 구조인 몰에서 CS 안내에 쓰인다.
  supplierId: z.string().optional(),
  supplierName: z.string().optional(),
  // 옵션 추가금. amount 에 이미 합산돼 있으나 분리해 보여줘야 하는 몰이 있다.
  optionAmount: z.number().optional(),
  // 세트(번들) 상품 정보. 번들이 아니면 비어 있다.
  bundle: z.boolean().optional(),
  bundleId: z.string().optional(),
  bundleName: z.string().optional(),
  bundleType: z.string().optional(),
  bundleItems: z.array(CommerceOrderBundleItemSchema).optional(),
  // 몰이 주문 안에서 이 상품 줄에 부여한 번호. id 와 달리 사람이 읽는 순번이다.
  itemNo: z.string().optional(),
  // 옵션 구성 방식(조합형·독립형·연동형 등) 원문 코드.
  optionType: z.string().optional(),
  // 배송 정보를 항목 단위로도 싣는다. fulfillments 는 배송 건 단위라 "이 상품의 송장번호" 를
  // 알려면 itemIds 로 되짚어야 한다.
  trackingNumber: z.string().optional(),
  trackingCompany: z.string().optional(),
  trackingCompanyName: z.string().optional(),
  // 이 항목이 속한 배송 건 코드. fulfillments[].id 와 대응한다.
  shippingCode: z.string().optional(),
  // 몰이 상품에 부여한 코드. productId(내부 식별자)·sku(품목 단위 재고 코드)와 다른 축이다. 판매자가 직접
  // 매긴 상품 단위 자체 코드는 이 자리에도 sku 에도 넣지 않는다 — 상품 단위 자리는 CommerceProduct.sellerProductCode
  // 이고, 주문 항목 쪽 자리는 지금 계약에 없다.
  productCode: z.string().optional(),
  // 이 줄의 할인 총액(amount × quantity 에서 빠진 금액)이며 단가가 아니다. 품목에 귀속되는 할인만 담고,
  // payment.discountAmount 에 이미 포함된 값이라 둘을 더하지 않는다. 0(할인 없음 확정)과 생략(앱이 알 수 없음)은
  // 다른 뜻이다.
  discountAmount: z.number().optional(),
});
export type CommerceOrderItem = ProtoBacked<
  z.infer<typeof CommerceOrderItemSchema>,
  ProtoCommerceOrderItem
>;

// 주문 단위로만 판정되는 클레임 가능 여부. 상품 단위 판정은 items[].claimability 다.
export const CommerceOrderClaimabilitySchema = z.object({
  // false 면 일부 상품만 취소할 수 없고 주문 전체만 취소할 수 있다. 없으면 앱이 판정하지 않았다는 뜻이다.
  partialCancelable: z.boolean().optional(),
  // partialCancelable 이 false 일 때 매니저에게 보일 사유.
  nonPartialCancelableReason: z.string().optional(),
});
export type CommerceOrderClaimability = ProtoBacked<
  z.infer<typeof CommerceOrderClaimabilitySchema>,
  ProtoCommerceOrderClaimability
>;

export const CommerceOrderSchema = z.object({
  id: z.string(),
  title: z.string(),
  orderedAt: z.number(),
  buyer: BuyerSchema.optional(),
  items: z.array(CommerceOrderItemSchema),
  payment: PaymentSchema,
  // 클레임/배송은 없는 게 정상인데 repeated 라 비면 protojson 이 키를 지운다.
  // protobuf 가 repeated 에 presence 를 주지 못해 계약에서 필수를 뗀다.
  fulfillments: z.array(FulfillmentSchema).optional(),
  shippingAddress: AddressSchema.optional(),
  claims: z.array(ClaimSchema).optional(),
  // 매니저가 몰 어드민의 해당 주문으로 바로 이동할 수 있는 링크.
  adminUrl: z.string().optional(),
  note: z.string().optional(),
  // payment.state 하나로는 부분환불·부분출하가 구분되지 않아 몰의 원문 상태를 함께 싣는다.
  displayFinancialStatus: z.string().optional(),
  displayFulfillmentStatus: z.string().optional(),
  test: z.boolean().optional(),
  firstOrder: z.boolean().optional(),
  closed: z.boolean().optional(),
  confirmed: z.boolean().optional(),
  taxesIncluded: z.boolean().optional(),
  totalWeight: z.number().optional(),
  // 주문이 생성된 경로(예: Online Store).
  appName: z.string().optional(),
  billingAddress: AddressSchema.optional(),
  customAttributes: z.array(OrderAttributeSchema).optional(),
  shippingLines: z.array(ShippingLineSchema).optional(),
  transactions: z.array(TransactionSchema).optional(),
  metafields: z.array(MetafieldSchema).optional(),
  // 주문이 들어온 경로를 몰이 식별하는 값. **비어 있지 않다고 해서 외부 마켓 주문이라는
  // 뜻은 아니다** — 자사몰 주문에도 자기 식별자를 넣는 몰이 있다(카페24는 self·cafe24·
  // mobile·mobile_d). 값의 의미는 몰마다 다르므로 특정 값을 가정하지 말고, 외부 마켓
  // 여부가 필요하면 marketOrderNo 유무를 함께 본다.
  marketId: z.string().optional(),
  // 외부 마켓(네이버·쿠팡 등)이 발번한 주문번호. 몰 주문번호(id)와 달라 CS 조회 키로 쓰인다.
  // 자사몰 주문이면 비어 있다.
  marketOrderNo: z.string().optional(),
  // 몰이 주문에 붙인 태그. ALF 워크플로가 주문 단위 분기 조건으로 쓴다. 상품 태그는
  // CommerceProductSchema.tags 로 따로 나간다.
  tags: z.array(z.string()).optional(),
  claimability: CommerceOrderClaimabilitySchema.optional(),
});
export type CommerceOrder = ProtoBacked<z.infer<typeof CommerceOrderSchema>, ProtoCommerceOrder>;

// --- I/O 스키마 (identifier + searchFilter + result 래핑) ---

export const CommerceIdentifierSchema = z.object({
  type: z.enum(["membership", "phone", "email"]),
  value: z.string(),
});
export type CommerceIdentifier = ProtoBacked<
  z.infer<typeof CommerceIdentifierSchema>,
  ProtoCommerceIdentifier
>;

export const CommerceGetOrdersInputSchema = z.object({
  identifier: CommerceIdentifierSchema.optional(),
  searchFilter: z.any().optional(),
  since: z.string().optional(),
  limit: z.number().int().optional(),
});
export type CommerceGetOrdersInput = ProtoBacked<
  z.infer<typeof CommerceGetOrdersInputSchema>,
  ProtoCommerceGetOrdersInput
>;

export const CommerceAppCapabilitiesSchema = z.object({
  getOrdersOptions: OperationOptionsSchema.optional(),
  requestCancelOrderOptions: OperationOptionsSchema.optional(),
  requestReturnOrderOptions: OperationOptionsSchema.optional(),
  acceptReturnOrderOptions: OperationOptionsSchema.optional(),
  requestExchangeOrderOptions: OperationOptionsSchema.optional(),
  changeShippingAddressOptions: OperationOptionsSchema.optional(),
  // 다른 *Options 와 같은 어휘다: required / optional 에는 getProducts 입력 필드명
  // (searchFilter·since·limit)을, 앱이 받는 searchFilter 키는 fieldConfigs["searchFilter.key"] 한 항목에
  // enum allowedValues 로 나열한다(getOrders 와 같은 방식). value 는 필터 키 이름(productId·state·createdAt),
  // label 은 그 키를 사람이 고를 때 보이는 표시 이름이다. 필터 없이 불러도 첫 페이지를 돌려주므로
  // required 는 비운다.
  getProductsOptions: OperationOptionsSchema.optional(),
  // 다른 *Options 와 같은 어휘다(optional 의 confirmationToken 은 받는 칸이라는 뜻뿐이다). 결제 수단은
  // fieldConfigs["payment.method"] 의 enum allowedValues 로 — value 는 표준 값(CommerceCreateOrderPaymentMethod)만,
  // 몰 원문 이름은 label 에. 확인을 요구하는 조건은 fieldConfigs["confirmationToken"], items 원소(서로 다른
  // 상품·옵션 줄) 수 상한은 fieldConfigs["items"] 의 freeform description 으로 알린다. 확인은 호출 단위라
  // 호출자는 응답의 requiresConfirmation 으로 판단한다.
  createOrderOptions: OperationOptionsSchema.optional(),
});
export type CommerceAppCapabilities = ProtoBacked<
  z.infer<typeof CommerceAppCapabilitiesSchema>,
  ProtoCommerceAppCapabilities
>;

export const CommerceGetAppConfigsOutputSchema = z.object({
  appCapabilities: CommerceAppCapabilitiesSchema.optional(),
});
export type CommerceGetAppConfigsOutput = ProtoBacked<
  z.infer<typeof CommerceGetAppConfigsOutputSchema>,
  ProtoCommerceGetAppConfigsOutput
>;

export const CommerceResultSchema = z.object({
  result: z.object({
    success: z.boolean(),
    errorMessage: z.string().optional(),
  }),
});
export type CommerceActionResult = ProtoBacked<
  z.infer<typeof CommerceResultSchema>,
  ProtoCommerceActionResult
>;

export const CommerceCancelOrderInputSchema = z.object({
  identifier: CommerceIdentifierSchema.optional(),
  orderId: z.string(),
  cancelItems: z.array(OrderClaimItemSchema).optional(),
  reason: ClaimReasonSchema.optional(),
  refundBankAccount: BankAccountSchema.optional(),
});
export type CommerceCancelOrderInput = ProtoBacked<
  z.infer<typeof CommerceCancelOrderInputSchema>,
  ProtoCommerceCancelOrderInput
>;

export const CommerceReturnOrderInputSchema = z.object({
  identifier: CommerceIdentifierSchema.optional(),
  orderId: z.string(),
  returnItems: z.array(OrderClaimItemSchema).optional(),
  reason: ClaimReasonSchema.optional(),
  requestPickup: z.boolean().optional(),
  pickupAddress: AddressSchema.optional(),
  refundBankAccount: BankAccountSchema.optional(),
  trackingNumber: z.string().optional(),
  trackingCompany: z.string().optional(),
  defectInfo: DefectInfoSchema.optional(),
});
export type CommerceReturnOrderInput = ProtoBacked<
  z.infer<typeof CommerceReturnOrderInputSchema>,
  ProtoCommerceReturnOrderInput
>;

export const CommerceAcceptReturnOrderInputSchema = z.object({
  identifier: CommerceIdentifierSchema.optional(),
  orderId: z.string(),
  returnItems: z.array(OrderClaimItemSchema).optional(),
  reason: ClaimReasonSchema.optional(),
  refundBankAccount: BankAccountSchema.optional(),
  pickupCompleted: z.boolean().optional(),
  requestPickup: z.boolean().optional(),
});
export type CommerceAcceptReturnOrderInput = ProtoBacked<
  z.infer<typeof CommerceAcceptReturnOrderInputSchema>,
  ProtoCommerceAcceptReturnOrderInput
>;

export const CommerceExchangeOrderInputSchema = z.object({
  identifier: CommerceIdentifierSchema.optional(),
  orderId: z.string(),
  beforeExchangeItems: z.array(OrderClaimItemSchema).optional(),
  afterExchangeItems: z.array(OrderExchangeItemSchema).optional(),
  reason: ClaimReasonSchema.optional(),
  requestPickup: z.boolean().optional(),
  pickupAddress: AddressSchema.optional(),
  refundBankAccount: BankAccountSchema.optional(),
  defectInfo: DefectInfoSchema.optional(),
});
export type CommerceExchangeOrderInput = ProtoBacked<
  z.infer<typeof CommerceExchangeOrderInputSchema>,
  ProtoCommerceExchangeOrderInput
>;

export const CommerceGetExchangeableItemsInputSchema = z.object({
  identifier: CommerceIdentifierSchema.optional(),
  orderId: z.string(),
  items: z.array(OrderClaimItemSchema).optional(),
});
export type CommerceGetExchangeableItemsInput = ProtoBacked<
  z.infer<typeof CommerceGetExchangeableItemsInputSchema>,
  ProtoCommerceGetExchangeableItemsInput
>;

export const CommerceVariantOptionSchema = z.object({
  name: z.string(),
  value: z.string(),
});
export type CommerceVariantOption = ProtoBacked<
  z.infer<typeof CommerceVariantOptionSchema>,
  ProtoCommerceVariantOption
>;

export const CommerceExchangeableVariantSchema = z.object({
  id: z.string(),
  additionalAmount: z.number(),
  options: z.array(CommerceVariantOptionSchema).optional(),
  // 재고 관리를 쓰지 않으면 수량 개념이 없어 비운다 — 0(품절)과 미제공(무제한)은 다른 뜻이다.
  stockQuantity: z.number().optional(),
  useInventory: z.boolean().optional(),
  selling: z.boolean().optional(),
  display: z.boolean().optional(),
});
export type CommerceExchangeableVariant = ProtoBacked<
  z.infer<typeof CommerceExchangeableVariantSchema>,
  ProtoCommerceExchangeableVariant
>;

export const CommerceExchangeableItemSchema = z.object({
  // 교환 후보의 대상이 되는 주문 아이템 id. 입력 items[].id 와 같은 값이고,
  // requestExchangeOrder 의 beforeExchangeItems[].id 로 그대로 넘긴다.
  id: z.string(),
  productId: z.string().optional(),
  variants: z.array(CommerceExchangeableVariantSchema).optional(),
});
export type CommerceExchangeableItem = ProtoBacked<
  z.infer<typeof CommerceExchangeableItemSchema>,
  ProtoCommerceExchangeableItem
>;

export const CommerceGetExchangeableItemsOutputSchema = z.object({
  exchangeableItems: z.array(CommerceExchangeableItemSchema).optional(),
});
export type CommerceGetExchangeableItemsOutput = ProtoBacked<
  z.infer<typeof CommerceGetExchangeableItemsOutputSchema>,
  ProtoCommerceGetExchangeableItemsOutput
>;

export const CommerceChangeShippingAddressInputSchema = z.object({
  identifier: CommerceIdentifierSchema.optional(),
  orderId: z.string(),
  newAddress: AddressSchema,
});
export type CommerceChangeShippingAddressInput = ProtoBacked<
  z.infer<typeof CommerceChangeShippingAddressInputSchema>,
  ProtoCommerceChangeShippingAddressInput
>;

// --- createOrder: 주문 생성 — 미결제 새 주문 ---

export const CommerceCreateOrderPaymentMethod = {
  bankTransfer: "bankTransfer",
} as const;

// 사유 코드 공용 목록. 출력의 reasonCode 는 열린 문자열이라 검증하지 않는다 — 오타 방지용 상수다.
export const CommerceCreateOrderReasonCode = {
  callerNotAllowed: "CALLER_NOT_ALLOWED",
  featureDisabled: "FEATURE_DISABLED",
  notConnected: "NOT_CONNECTED",
  notConfigured: "NOT_CONFIGURED",
  invalidRequest: "INVALID_REQUEST",
  confirmationRequired: "CONFIRMATION_REQUIRED",
  confirmationInvalid: "CONFIRMATION_INVALID",
  confirmationExpired: "CONFIRMATION_EXPIRED",
  confirmationTooEarly: "CONFIRMATION_TOO_EARLY",
  confirmationUnavailable: "CONFIRMATION_UNAVAILABLE",
  rateLimited: "RATE_LIMITED",
  rateLimitUnavailable: "RATE_LIMIT_UNAVAILABLE",
  invalidProduct: "INVALID_PRODUCT",
  optionRequired: "OPTION_REQUIRED",
  invalidVariant: "INVALID_VARIANT",
  optionUnsupported: "OPTION_UNSUPPORTED",
  outOfStock: "OUT_OF_STOCK",
  amountMismatch: "AMOUNT_MISMATCH",
  duplicateOrder: "DUPLICATE_ORDER",
  inProgress: "IN_PROGRESS",
  idempotencyKeyReused: "IDEMPOTENCY_KEY_REUSED",
  unreachable: "UNREACHABLE",
  unexpectedResponse: "UNEXPECTED_RESPONSE",
  ambiguous: "AMBIGUOUS",
} as const;

export const CommerceCreateOrderItemSchema = z.object({
  // getProducts 의 products[].id·variants[].id 와 같은 값이다.
  productId: z.string().min(1),
  variantId: z.string().optional(),
  quantity: z.number().int().min(1).max(2147483647),
});
export type CommerceCreateOrderItem = ProtoBacked<
  z.infer<typeof CommerceCreateOrderItemSchema>,
  ProtoCommerceCreateOrderItem
>;

// 값이 온 칸은 그 값을 쓰고, 빈 칸(없음·빈 문자열·공백뿐)만 앱이 채운다. 무엇으로 채울지는 caller.type 으로 정한다.
// user 는 호출 맥락의 고객 프로필로, manager 는 identifier 가 회원 ID 면 회원 조회로 채운다. 그 밖의 호출(system·app 등)은
// 채우지 않는다 — user 가 아니라고 manager 로 보지 않는다. 입력에 적힌 ID 로 고객 프로필을 조회하지 않는다. 그래도 이름이나
// 전화가 비면 주문하지 않고 INVALID_REQUEST 와 빠진 칸 이름으로 답한다. 조회 자체가 실패하면 빈 칸으로 보지 않고
// UNREACHABLE(retryable true)로 답한다.
export const CommerceCreateOrderOrdererSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
});
export type CommerceCreateOrderOrderer = ProtoBacked<
  z.infer<typeof CommerceCreateOrderOrdererSchema>,
  ProtoCommerceCreateOrderOrderer
>;

// name·phone 이 비면 앱이 (채운 뒤의) 주문자 이름·전화로 채운다.
export const CommerceCreateOrderReceiverSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  zipcode: z.string().min(1),
  address1: z.string().min(1),
  address2: z.string().optional(),
});
export type CommerceCreateOrderReceiver = ProtoBacked<
  z.infer<typeof CommerceCreateOrderReceiverSchema>,
  ProtoCommerceCreateOrderReceiver
>;

export const CommerceCreateOrderPaymentSchema = z.object({
  // createOrderOptions 가 알린 표준 값 중 하나. 결제 수단이 늘 때 SDK 릴리즈 없이 광고만 바꾸도록 enum 으로 막지 않는다.
  method: z.string().min(1),
  // 비우면 (채운 뒤의) 주문자 이름으로 입금받는다.
  depositorName: z.string().optional(),
});
export type CommerceCreateOrderPayment = ProtoBacked<
  z.infer<typeof CommerceCreateOrderPaymentSchema>,
  ProtoCommerceCreateOrderPayment
>;

export const CommerceCreateOrderInputSchema = z.object({
  // 앱이 이 함수를 userAuthorization 보호 목록에 넣고 채널이 켜면 ALF 고객 호출에는 필수다.
  identifier: CommerceIdentifierSchema.optional(),
  items: z.array(CommerceCreateOrderItemSchema).min(1),
  // orderer 를 먼저 채우고 receiver 를 채운다. 채운 값은 summaryText 에 보이고 확인 토큰은 그 값에 묶인다.
  orderer: CommerceCreateOrderOrdererSchema.optional(),
  receiver: CommerceCreateOrderReceiverSchema,
  shippingMessage: z.string().optional(),
  payment: CommerceCreateOrderPaymentSchema,
  // 채널 단위. 앱은 몰에 제출을 시작할 때 이 키(확인 단계는 토큰)와, 키와 상관없는 같은 내용(키·토큰을 뺀 입력)으로
  // 기록을 없을 때만 원자적으로 만들고, 있으면 그 기록대로 답한다. 같은 내용 기록에 막혀 IN_PROGRESS·AMBIGUOUS·
  // DUPLICATE_ORDER 로 답한 호출도 자기 키(확인 단계는 토큰)에 같은 답을 남긴다. 잠금이 끝난 처리 중 기록은 AMBIGUOUS.
  // 보관 하한은 키 24시간, 같은 내용 10분. 같은 키·다른 내용은 IDEMPOTENCY_KEY_REUSED. ASCII 로 전달한다.
  // 같은 내용 기록은 orderer.name·receiver.name·shippingMessage·payment.depositorName 만 다른 호출도 같은 내용으로 볼 수
  // 있고(의무는 아니다), 이미 만든 주문이 있으면 DUPLICATE_ORDER 로 답한다. 같은 키·토큰끼리 비교할 때는 값이 온 칸이면
  // 빼지 않는다. 확인이 필요한 호출에서는 토큰이 키를 대신하므로 이 키로 기록을 만들지 않고, 누가 불렀든 응답에 되돌린다.
  // 같은 내용은 orderer·receiver 를 채운 뒤의 값으로 비교한다. 같은 키의 기록은 채우기 전에 조회하고, 같은 키로 다시 온
  // 호출의 빈 칸은 채우지 않고 비교에서도 뺀다.
  idempotencyKey: z.string().max(128).optional(),
  // 확인 2단계의 제출 토큰. 앞선 응답의 confirmationToken 을 그대로 넘긴다. 확인 단계는 이 토큰이 멱등 단위다 — 기록은
  // 24시간이면서 토큰 만료 이후까지 남기고, 만료·무효 검사보다 먼저 조회한다. 같은 토큰·다른 내용은 CONFIRMATION_INVALID.
  // 토큰은 발급받은 호출 주체(호출자와 상담 대화)에 묶고 기록에도 함께 남긴다. 기록이 없는 첫 제출도 포함해, 묶인 값을
  // 쓰거나 기록대로 답하기 전에 먼저 대조한다 — 다르면 주문하지 않고 원래 주문도 싣지 않고 CONFIRMATION_INVALID.
  // orderer·receiver 의 빈 칸은 다시 채우지 않고 토큰에 묶인 값을 쓴다.
  confirmationToken: z.string().max(128).optional(),
});
export type CommerceCreateOrderInput = ProtoBacked<
  z.infer<typeof CommerceCreateOrderInputSchema>,
  ProtoCommerceCreateOrderInput
>;

export const CommerceCreatedOrderSchema = z.object({
  // getOrders 의 orders[].id, 주문 변경 함수의 orderId 와 같은 값이다.
  id: z.string(),
  // 금액을 읽지 못하면 통째로 뺀다 — state·currency·totalAmount 를 지어내지 않는다. methods 는
  // createOrderOptions 가 알린 표준 값(bankTransfer)이라 getOrders 의 몰 원문 이름과 다르다.
  payment: PaymentSchema.optional(),
  // 한 칸이라도 읽지 못하면 통째로 뺀다.
  bankAccount: BankAccountSchema.optional(),
  depositorName: z.string().optional(),
  depositGuide: z.string().optional(),
});
export type CommerceCreatedOrder = ProtoBacked<
  z.infer<typeof CommerceCreatedOrderSchema>,
  ProtoCommerceCreatedOrder
>;

// 출력에는 enum·길이 제약을 걸지 않는다. 주문을 만든 뒤 응답 검증이 떨어지면 호출자가 실패로 보고
// 다시 불러 중복 주문이 된다. retryAfterSeconds 만 예외다 — RATE_LIMITED·CONFIRMATION_TOO_EARLY·
// RATE_LIMIT_UNAVAILABLE·CONFIRMATION_UNAVAILABLE 응답에만 싣고, 모두 주문이 없는 응답이다.
export const CommerceCreateOrderOutputSchema = z.object({
  result: CommerceResultSchema.shape.result,
  reasonCode: z.string().optional(),
  // requiresConfirmation 을 먼저 보고, 이 칸이 없으면 false 로 읽는다. AMBIGUOUS·CONFIRMATION_REQUIRED·
  // IN_PROGRESS 는 false 다(IN_PROGRESS 는 같은 키(확인 단계는 같은 토큰)가 있을 때만 잠시 뒤 다시 묻고, 몇 번 물어도
  // 같으면 AMBIGUOUS 처럼 다룬다).
  retryable: z.boolean().optional(),
  // 같은 키·토큰이면 원래 주문을 재전송하며 true(success true·원래 order). 키와 상관없이 같은 내용이면 이미 만든
  // 주문이 있다는 뜻으로 true — 원래 order 를 싣지 않고 DUPLICATE_ORDER(success false·retryable false)로 답한다.
  duplicate: z.boolean().optional(),
  order: CommerceCreatedOrderSchema.optional(),
  // true 면 이 호출은 확인 대기다(확인은 호출마다 정해진다) — result.success 가 false 여도 실패가 아니다.
  requiresConfirmation: z.boolean().optional(),
  confirmationToken: z.string().optional(),
  // RFC 3339 시각.
  confirmationExpiresAt: z.string().optional(),
  summaryText: z.string().optional(),
  // int32 정수 초. 위 네 코드의 응답에만 싣는다.
  retryAfterSeconds: z.number().int().nonnegative().max(2147483647).optional(),
  idempotencyKey: z.string().optional(),
});
export type CommerceCreateOrderOutput = ProtoBacked<
  z.infer<typeof CommerceCreateOrderOutputSchema>,
  ProtoCommerceCreateOrderOutput
>;

// --- product 그룹: 카탈로그 열람·ID 조회. 이름 검색은 받지 않는다 ---

export const CommerceProductVariantSchema = z.object({
  // getOrders 의 items[].variantId, requestExchangeOrder 의 afterExchangeItems[].variantId 와 같은 값이다.
  id: z.string(),
  // variant 의 절대 판매가. CommerceExchangeableVariant.additionalAmount(추가금)와 뜻이 다르다.
  price: z.number(),
  // 재고를 관리하지 않으면 비운다 — 0 과 미제공은 다른 뜻이다. 수량만 나타내며, 0 이어도 팔 수 있는지는
  // availableForSale 로 본다.
  stockQuantity: z.number().optional(),
  options: z.array(CommerceVariantOptionSchema).optional(),
  // 품목 단위 재고 코드. getOrders 의 items[].sku 와 같은 값이다. 몰의 sku 자체가 판매자 입력값이면(Shopify)
  // 그대로 싣는다. 몰이 sku 와 별도로 판매자 품목 코드 입력란을 두는 경우(카페24 "자체 품목코드")에는 그 값을
  // 여기에 넣지 않는다 — 지금 계약에 그 자리는 없다.
  sku: z.string().optional(),
  // 재고 관리 여부. false 면 stockQuantity 를 비운다. 모르면 비운다(false 와 미제공은 다른 뜻이다).
  useInventory: z.boolean().optional(),
  // 품목 단위 판매 가능 여부. 상품 단위 진열·판매는 CommerceProduct.state 로 본다 — state 가 inactive 면
  // 이 값과 상관없이 팔 수 없다. 모르면 비운다.
  availableForSale: z.boolean().optional(),
});
export type CommerceProductVariant = ProtoBacked<
  z.infer<typeof CommerceProductVariantSchema>,
  ProtoCommerceProductVariant
>;

export const CommerceProductSchema = z.object({
  // getOrders 의 items[].productId 와 같은 값이다.
  id: z.string(),
  name: z.string(),
  // 상품 단위 판매가. 가격을 variant 에만 두는 몰이 있어 필수가 아니다 — 대표값을 지어내는 대신 비우고,
  // 소비자는 variants[].price 로 내려가 읽는다. 0 원은 무료라는 뜻이다.
  price: z.number().optional(),
  originalPrice: z.number().optional(),
  // 상품이 아니라 이 연동(몰)의 통화. price·originalPrice 를 실으면 함께 싣는다.
  currency: z.string().optional(),
  // 판단할 수 없으면 비운다 — 기본값으로 active 를 넣지 않는다. 닫힌 집합이라 몰 고유 상태(draft 등)는
  // 앱이 두 값으로 매핑한다.
  state: z.enum(["active", "inactive"]).optional(),
  imageUrl: z.string().optional(),
  // 상품 이미지 전체. 대표 이미지도 포함한다.
  images: z.array(z.string()).optional(),
  productUrl: z.string().optional(),
  description: z.string().optional(),
  summary: z.string().optional(),
  vendor: z.string().optional(),
  productType: z.string().optional(),
  // 카테고리 이름 목록.
  categories: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  // 몰에서 상품이 만들어진 시각(epoch ms). searchFilter 의 createdAt 도 이 축이다.
  createdAt: z.number().optional(),
  // epoch ms. 몰의 수정 시각이 아니라 앱이 상품을 저장한 시각일 수 있다.
  updatedAt: z.number().optional(),
  variants: z.array(CommerceProductVariantSchema).optional(),
  // 몰이 상품에 부여한 사람이 읽는 코드. getOrders 의 items[].productCode 와 같은 값이다. 없는 몰은 비운다.
  productCode: z.string().optional(),
  // 판매자가 상품 단위로 직접 매긴 코드. 플랫폼이 자동 부여하는 productCode 와 다른 축이고, 품목 단위 코드인
  // variants[].sku 와 상속 관계가 아니라 별개다 — 상품 코드가 비어도 품목 코드는 채워질 수 있다. 상품 단위
  // 자리가 없고 코드를 variant 에만 두는 몰은 비운다. 공통 searchFilter 키로는 정의하지 않았다. 지금 계약에는
  // getOrders 의 items[]·bundleItems[] 에 대응 필드가 없고, 몰이 sku 와 별도로 입력받는 품목 단위 판매자
  // 코드(카페24 "자체 품목코드")의 자리도 없다 — 그 값을 sku 에 넣지 않는다.
  sellerProductCode: z.string().optional(),
  // Whole-product sellable stock; omit unknown/unmanaged inventory. Variant stock,
  // when provided, must also permit a sale. Zero is distinct from absence.
  stockQuantity: z.number().nonnegative().optional(),
});
export type CommerceProduct = ProtoBacked<
  z.infer<typeof CommerceProductSchema>,
  ProtoCommerceProduct
>;

export const CommerceGetOrdersOutputSchema = z.object({
  orders: z.array(CommerceOrderSchema).optional(),
  next: z.string().optional(),
  // orders 의 아이템이 가리키는 상품. products[].id 와 orders[].items[].productId 를 맞춰 조인하고,
  // variant 는 products[].variants[].id 와 items[].variantId 로 조인한다. 상품을 함께 읽지 못하는
  // 몰은 생략한다. 같은 상품은 한 번만 싣는다.
  products: z.array(CommerceProductSchema).optional(),
});
export type CommerceGetOrdersOutput = ProtoBacked<
  z.infer<typeof CommerceGetOrdersOutputSchema>,
  ProtoCommerceGetOrdersOutput
>;

// Existing Cafe24 searchProducts names and zero-value semantics are intentional.
export const CommerceSearchProductImageSchema = z.object({
  bucket: z.string(),
  key: z.string(),
  id: z.string(),
  type: z.string(),
  name: z.string(),
  ext: z.string().optional(),
  size: z.number().int(),
  contentType: z.string().optional(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  animated: z.boolean().optional(),
});
export type CommerceSearchProductImage = ProtoBacked<
  z.infer<typeof CommerceSearchProductImageSchema>,
  ProtoCommerceSearchProductImage
>;

export const CommerceSearchProductOptionSchema = z.object({
  name: z.string().optional(),
  value: z.string().optional(),
});
export type CommerceSearchProductOption = ProtoBacked<
  z.infer<typeof CommerceSearchProductOptionSchema>,
  ProtoCommerceSearchProductOption
>;

export const CommerceSearchProductVariantSchema = z.object({
  variantId: z.string().optional(),
  amount: z.number().optional(),
  quantity: z.number().optional(),
  useInventory: z.boolean().optional(),
  options: z.array(CommerceSearchProductOptionSchema).optional(),
});
export type CommerceSearchProductVariant = ProtoBacked<
  z.infer<typeof CommerceSearchProductVariantSchema>,
  ProtoCommerceSearchProductVariant
>;

export const CommerceSearchProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  appCommerceType: z.string().optional(),
  defaultImage: CommerceSearchProductImageSchema.optional(),
  images: z.array(z.string()).optional(),
  amount: z.number().optional(),
  retailAmount: z.number().optional(),
  currency: z.string().optional(),
  state: z.string().optional(),
  vendor: z.string().optional(),
  productType: z.string().optional(),
  categories: z.array(z.string()).optional(),
  summary: z.string().optional(),
  description: z.string().optional(),
  productUrl: z.string().optional(),
  tags: z.array(z.string()).optional(),
  createdAt: z.number().int().optional(),
  updatedAt: z.number().int().optional(),
  variants: z.array(CommerceSearchProductVariantSchema).optional(),
});
export type CommerceSearchProduct = ProtoBacked<
  z.infer<typeof CommerceSearchProductSchema>,
  ProtoCommerceSearchProduct
>;

export const CommerceSearchProductInputSchema = z.object({
  query: z.string().optional(),
  size: z.number().int().optional(),
  // Expression validation belongs to the search core. Preserve unknown keys so
  // invalid filters are rejected there rather than silently stripped by Zod.
  searchFilter: z.record(z.string(), z.unknown()).nullable().optional(),
  since: z.string().optional(),
});
export type CommerceSearchProductInput = ProtoBacked<
  z.infer<typeof CommerceSearchProductInputSchema>,
  ProtoCommerceSearchProductInput
>;

export const CommerceSearchProductOutputSchema = z.object({
  products: z.array(CommerceSearchProductSchema),
  next: z.string().optional(),
});
export type CommerceSearchProductOutput = ProtoBacked<
  z.infer<typeof CommerceSearchProductOutputSchema>,
  ProtoCommerceSearchProductOutput
>;

export const CommerceGetProductsInputSchema = z.object({
  // 공통 키는 productId(복수 id 조회 포함 — any-of 는 $eq 에 복수 values)·state·createdAt.
  // 광고하지 않은 키는 앱이 BadRequest 로 거부한다.
  searchFilter: z.any().optional(),
  since: z.string().optional(),
  // 앱이 기본값(10)과 상한(50)을 둔다.
  limit: z.number().int().optional(),
});
export type CommerceGetProductsInput = ProtoBacked<
  z.infer<typeof CommerceGetProductsInputSchema>,
  ProtoCommerceGetProductsInput
>;

export const CommerceGetProductsOutputSchema = z.object({
  products: z.array(CommerceProductSchema).optional(),
  next: z.string().optional(),
});
export type CommerceGetProductsOutput = ProtoBacked<
  z.infer<typeof CommerceGetProductsOutputSchema>,
  ProtoCommerceGetProductsOutput
>;

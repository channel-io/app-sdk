package commerce

import sdkv1 "github.com/channel-io/app-sdk/go/internal/gen/channel/app/sdk/v1"

const (
	ExtensionName = "commerce"
	SystemVersion = "v1"

	FunctionGetAppConfigs         = "extension.commerce.core.getAppConfigs"
	FunctionGetOrders             = "extension.commerce.order.getOrders"
	FunctionRequestCancelOrder    = "extension.commerce.order.requestCancelOrder"
	FunctionRequestReturnOrder    = "extension.commerce.order.requestReturnOrder"
	FunctionAcceptReturnOrder     = "extension.commerce.order.acceptReturnOrder"
	FunctionRequestExchangeOrder  = "extension.commerce.order.requestExchangeOrder"
	FunctionGetExchangeableItems  = "extension.commerce.order.getExchangeableItems"
	FunctionChangeShippingAddress = "extension.commerce.order.changeShippingAddress"
	FunctionCreateOrder           = "extension.commerce.order.createOrder"
	FunctionGetProducts           = "extension.commerce.product.getProducts"
	FunctionSearchProduct         = "extension.commerce.product.searchProduct"
)

// commerce 전용 타입
type Order = sdkv1.CommerceOrder
type OrderItem = sdkv1.CommerceOrderItem
type OrderBundleItem = sdkv1.CommerceOrderBundleItem

// 주문 단위 클레임 가능 여부. 상품 단위 판정은 Claimability 다.
type OrderClaimability = sdkv1.CommerceOrderClaimability
type Identifier = sdkv1.CommerceIdentifier
type AppCapabilities = sdkv1.CommerceAppCapabilities
type GetOrdersInput = sdkv1.CommerceGetOrdersInput
type GetOrdersOutput = sdkv1.CommerceGetOrdersOutput
type GetAppConfigsInput = sdkv1.CommerceGetAppConfigsInput
type GetAppConfigsOutput = sdkv1.CommerceGetAppConfigsOutput
type ActionResult = sdkv1.CommerceActionResult
type CancelOrderInput = sdkv1.CommerceCancelOrderInput
type ReturnOrderInput = sdkv1.CommerceReturnOrderInput
type AcceptReturnOrderInput = sdkv1.CommerceAcceptReturnOrderInput
type ExchangeOrderInput = sdkv1.CommerceExchangeOrderInput
type GetExchangeableItemsInput = sdkv1.CommerceGetExchangeableItemsInput
type GetExchangeableItemsOutput = sdkv1.CommerceGetExchangeableItemsOutput
type ChangeShippingAddressInput = sdkv1.CommerceChangeShippingAddressInput
type GetProductsInput = sdkv1.CommerceGetProductsInput
type GetProductsOutput = sdkv1.CommerceGetProductsOutput
type ResultBody = sdkv1.CommerceResultBody

// 주문 생성. 주문자·수령인은 필수 칸과 빈 칸을 채우는 규칙이 달라 Buyer·Address 와 따로 둔다.
type CreateOrderInput = sdkv1.CommerceCreateOrderInput
type CreateOrderOutput = sdkv1.CommerceCreateOrderOutput
type CreateOrderItem = sdkv1.CommerceCreateOrderItem
type CreateOrderOrderer = sdkv1.CommerceCreateOrderOrderer
type CreateOrderReceiver = sdkv1.CommerceCreateOrderReceiver
type CreateOrderPayment = sdkv1.CommerceCreateOrderPayment
type CreatedOrder = sdkv1.CommerceCreatedOrder

// createOrder 결제 수단 표준 값. 몰 원문 이름은 allowedValues 의 label 에만 둔다.
const CreateOrderPaymentMethodBankTransfer = "bankTransfer"

// createOrder 사유 코드 공용 목록. 출력은 열린 문자열이라 SDK 가 검증하지 않는다 — 오타 방지용이다.
const (
	CreateOrderReasonCodeCallerNotAllowed        = "CALLER_NOT_ALLOWED"
	CreateOrderReasonCodeFeatureDisabled         = "FEATURE_DISABLED"
	CreateOrderReasonCodeNotConnected            = "NOT_CONNECTED"
	CreateOrderReasonCodeNotConfigured           = "NOT_CONFIGURED"
	CreateOrderReasonCodeInvalidRequest          = "INVALID_REQUEST"
	CreateOrderReasonCodeConfirmationRequired    = "CONFIRMATION_REQUIRED"
	CreateOrderReasonCodeConfirmationInvalid     = "CONFIRMATION_INVALID"
	CreateOrderReasonCodeConfirmationExpired     = "CONFIRMATION_EXPIRED"
	CreateOrderReasonCodeConfirmationTooEarly    = "CONFIRMATION_TOO_EARLY"
	CreateOrderReasonCodeConfirmationUnavailable = "CONFIRMATION_UNAVAILABLE"
	CreateOrderReasonCodeRateLimited             = "RATE_LIMITED"
	CreateOrderReasonCodeRateLimitUnavailable    = "RATE_LIMIT_UNAVAILABLE"
	CreateOrderReasonCodeInvalidProduct          = "INVALID_PRODUCT"
	CreateOrderReasonCodeOptionRequired          = "OPTION_REQUIRED"
	CreateOrderReasonCodeInvalidVariant          = "INVALID_VARIANT"
	CreateOrderReasonCodeOptionUnsupported       = "OPTION_UNSUPPORTED"
	CreateOrderReasonCodeOutOfStock              = "OUT_OF_STOCK"
	CreateOrderReasonCodeAmountMismatch          = "AMOUNT_MISMATCH"
	CreateOrderReasonCodeDuplicateOrder          = "DUPLICATE_ORDER"
	CreateOrderReasonCodeInProgress              = "IN_PROGRESS"
	CreateOrderReasonCodeIdempotencyKeyReused    = "IDEMPOTENCY_KEY_REUSED"
	CreateOrderReasonCodeUnreachable             = "UNREACHABLE"
	CreateOrderReasonCodeUnexpectedResponse      = "UNEXPECTED_RESPONSE"
	CreateOrderReasonCodeAmbiguous               = "AMBIGUOUS"
)

// Search types preserve Cafe24's size/amount/quantity contract.
type SearchProductInput = sdkv1.CommerceSearchProductInput
type SearchProductOutput = sdkv1.CommerceSearchProductOutput
type SearchProduct = sdkv1.CommerceSearchProduct
type SearchProductImage = sdkv1.CommerceSearchProductImage
type SearchProductVariant = sdkv1.CommerceSearchProductVariant
type SearchProductOption = sdkv1.CommerceSearchProductOption

// 변경 없는 값 타입은 Order* / Buyer 재사용
type Buyer = sdkv1.Buyer
type Address = sdkv1.OrderAddress
type BankAccount = sdkv1.OrderBankAccount
type ClaimReason = sdkv1.OrderClaimReason
type ClaimItem = sdkv1.OrderClaimItem
type Claimability = sdkv1.OrderClaimability
type Claim = sdkv1.OrderClaim
type Payment = sdkv1.OrderPayment
type Fulfillment = sdkv1.OrderFulfillment
type FulfillmentItem = sdkv1.OrderFulfillmentItem
type ExchangeItem = sdkv1.OrderExchangeItem
type DefectInfo = sdkv1.OrderDefectInfo
type OperationOptions = sdkv1.OrderOperationOptions
type FieldConfig = sdkv1.OrderFieldConfig
type AllowedValue = sdkv1.OrderAllowedValue

// 주문에 딸린 값 타입. 생성 코드는 internal 이라 별칭 없이는 앱이 만들 수 없다.
type TaxLine = sdkv1.OrderTaxLine
type Attribute = sdkv1.OrderAttribute
type ShippingLine = sdkv1.OrderShippingLine
type Transaction = sdkv1.OrderTransaction
type Metafield = sdkv1.OrderMetafield

// 교환 후보. getExchangeableItems 응답에서만 채워진다.
type ExchangeableItem = sdkv1.CommerceExchangeableItem
type ExchangeableVariant = sdkv1.CommerceExchangeableVariant

// 상품 카탈로그. getProducts 응답에서만 채워진다. ProductVariant.Price 는 절대가라
// ExchangeableVariant.AdditionalAmount(추가금)와 뜻이 다르다.
type Product = sdkv1.CommerceProduct
type ProductVariant = sdkv1.CommerceProductVariant

// variant 옵션(name/value). 교환 후보와 상품 variant 가 함께 쓴다.
type VariantOption = sdkv1.CommerceVariantOption

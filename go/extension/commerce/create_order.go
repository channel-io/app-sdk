package commerce

import (
	"context"
	"unicode/utf8"

	"github.com/channel-io/app-sdk/go/appsdk"
)

// createOrderTokenMaxLength 는 idempotencyKey·confirmationToken 의 문자 수 상한이다.
const createOrderTokenMaxLength = 128

// handleCreateOrder 는 핸들러 전에 표준 구조를 검사한다. 디코딩은 모르는 칸을 버릴 뿐 스키마를
// 검증하지 않아, 이 검사가 없으면 Go 앱에는 필수 칸 누락이 그대로 들어온다.
func handleCreateOrder(handler appsdk.TypedHandlerFunc[CreateOrderInput, CreateOrderOutput]) appsdk.FunctionOption {
	return appsdk.HandleProto(func(ctx context.Context, fnCtx appsdk.Context, input *CreateOrderInput) (*CreateOrderOutput, error) {
		if reason := validateCreateOrderInput(input); reason != "" {
			return nil, appsdk.NewError(appsdk.CodeBadRequest, "invalidParams", reason)
		}
		output, err := handler(ctx, fnCtx, input)
		if err != nil {
			return nil, err
		}
		// 빈 응답은 주문이 생겼는지 알 수 없어 성공처럼 내리지 않는다.
		if output == nil {
			return nil, appsdk.NewError(appsdk.CodeInternal, "invalidResult", "createOrder handler returned no output")
		}
		// 재시도 판단 칸은 항상 내린다. AMBIGUOUS·IN_PROGRESS 는 주문이 생겼을 수 있어 재시도를 막는다.
		if reason := output.GetReasonCode(); output.Retryable == nil || reason == CreateOrderReasonCodeAmbiguous || reason == CreateOrderReasonCodeInProgress {
			output.Retryable = new(bool)
		}
		if output.Duplicate == nil {
			duplicate := output.GetReasonCode() == CreateOrderReasonCodeDuplicateOrder
			output.Duplicate = &duplicate
		}
		return output, nil
	})
}

// 메시지에는 칸 이름만 싣는다 — 입력값은 개인정보다.
func validateCreateOrderInput(input *CreateOrderInput) string {
	if len(input.GetItems()) == 0 {
		return "items must have at least one item"
	}
	for _, item := range input.GetItems() {
		if item.GetProductId() == "" {
			return "items[].productId is required"
		}
		if item.GetQuantity() < 1 {
			return "items[].quantity must be at least 1"
		}
	}
	orderer := input.GetOrderer()
	if orderer.GetName() == "" || orderer.GetPhone() == "" {
		return "orderer.name and orderer.phone are required"
	}
	receiver := input.GetReceiver()
	if receiver.GetName() == "" || receiver.GetPhone() == "" || receiver.GetZipcode() == "" || receiver.GetAddress1() == "" {
		return "receiver.name, receiver.phone, receiver.zipcode and receiver.address1 are required"
	}
	if input.GetPayment().GetMethod() == "" {
		return "payment.method is required"
	}
	if utf8.RuneCountInString(input.GetIdempotencyKey()) > createOrderTokenMaxLength {
		return "idempotencyKey must be at most 128 characters"
	}
	if utf8.RuneCountInString(input.GetConfirmationToken()) > createOrderTokenMaxLength {
		return "confirmationToken must be at most 128 characters"
	}
	return ""
}

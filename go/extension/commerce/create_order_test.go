package commerce_test

import (
	"context"
	"encoding/json"
	"strings"
	"testing"

	"github.com/channel-io/app-sdk/go/appsdk"
	"github.com/channel-io/app-sdk/go/extension/commerce"
)

func createOrderParams(mutate func(map[string]any)) json.RawMessage {
	params := map[string]any{
		"items":    []any{map[string]any{"productId": "p1", "quantity": 1}},
		"orderer":  map[string]any{"name": "buyer", "phone": "01000000000"},
		"receiver": map[string]any{"name": "receiver", "phone": "01000000000", "zipcode": "06236", "address1": "street"},
		"payment":  map[string]any{"method": commerce.CreateOrderPaymentMethodBankTransfer},
	}
	mutate(params)
	raw, _ := json.Marshal(params)
	return raw
}

func callCreateOrder(t *testing.T, params json.RawMessage, output *commerce.CreateOrderOutput) (appsdk.FunctionResponse, bool) {
	t.Helper()
	called := false
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(commerce.Extension().CreateOrder(func(context.Context, appsdk.Context, *commerce.CreateOrderInput) (*commerce.CreateOrderOutput, error) {
		called = true
		return output, nil
	})); err != nil {
		t.Fatal(err)
	}
	return app.HandleRequest(context.Background(), appsdk.FunctionRequest{Method: commerce.FunctionCreateOrder, Params: params}), called
}

// setCreateOrderField 는 그룹 안의 칸 하나만 바꾼다. items 는 첫 원소를 바꾼다.
func setCreateOrderField(group, key string, value any) func(map[string]any) {
	return func(p map[string]any) {
		target, ok := p[group].(map[string]any)
		if !ok {
			target = p[group].([]any)[0].(map[string]any)
		}
		target[key] = value
	}
}

func TestCreateOrderRejectsStructuralErrorsBeforeHandler(t *testing.T) {
	cases := map[string]func(map[string]any){
		"items[].productId":   setCreateOrderField("items", "productId", ""),
		"items[].quantity":    setCreateOrderField("items", "quantity", 0),
		"quantity over int32": setCreateOrderField("items", "quantity", 2147483648),
		"receiver.zipcode":    setCreateOrderField("receiver", "zipcode", ""),
		"receiver.address1":   setCreateOrderField("receiver", "address1", ""),
		"payment.method":      setCreateOrderField("payment", "method", ""),
		"no receiver":         func(p map[string]any) { delete(p, "receiver") },
		"no items":            func(p map[string]any) { p["items"] = []any{} },
		"long token":          func(p map[string]any) { p["confirmationToken"] = strings.Repeat("가", 129) },
		"long key":            func(p map[string]any) { p["idempotencyKey"] = strings.Repeat("k", 129) },
	}
	for name, mutate := range cases {
		t.Run(name, func(t *testing.T) {
			response, called := callCreateOrder(t, createOrderParams(mutate), &commerce.CreateOrderOutput{})
			if response.Error == nil || response.Error.Code != appsdk.CodeBadRequest || response.Error.Type != "invalidParams" || called {
				t.Fatalf("expected invalidParams before handler, got %+v (called=%v)", response.Error, called)
			}
		})
	}
}

func TestCreateOrderPassesBlankContactsToHandler(t *testing.T) {
	cases := map[string]func(map[string]any){
		"no orderer":    func(p map[string]any) { delete(p, "orderer") },
		"empty orderer": func(p map[string]any) { p["orderer"] = map[string]any{} },
		"empty name":    setCreateOrderField("orderer", "name", ""),
		"empty phone":   setCreateOrderField("orderer", "phone", ""),
		"no receiver name and phone": func(p map[string]any) {
			p["receiver"] = map[string]any{"zipcode": "06236", "address1": "street"}
		},
		"empty receiver name":  setCreateOrderField("receiver", "name", ""),
		"empty receiver phone": setCreateOrderField("receiver", "phone", ""),
	}
	for name, mutate := range cases {
		t.Run(name, func(t *testing.T) {
			response, called := callCreateOrder(t, createOrderParams(mutate), &commerce.CreateOrderOutput{})
			if response.Error != nil || !called {
				t.Fatalf("expected handler to run, got %+v (called=%v)", response.Error, called)
			}
		})
	}
}

func TestCreateOrderNormalizesHandlerOutput(t *testing.T) {
	failed, retryable := false, true
	cases := map[string]struct {
		output        *commerce.CreateOrderOutput
		wantInternal  bool
		wantRetryable bool
		wantDuplicate bool
	}{
		"duplicate order defaults duplicate": {output: &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.CreateOrderReasonCodeDuplicateOrder}, wantDuplicate: true},
		"unset flags emitted as false":       {output: &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.CreateOrderReasonCodeOutOfStock}},
		"ambiguous is never retryable":       {output: &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.CreateOrderReasonCodeAmbiguous, Retryable: &retryable}},
		"in progress is never retryable":     {output: &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.CreateOrderReasonCodeInProgress, Retryable: &retryable}},
		"rate limited keeps retryable":       {output: &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.CreateOrderReasonCodeRateLimited, Retryable: &retryable}, wantRetryable: true},
		"nil output is an error":             {wantInternal: true},
	}
	for name, tc := range cases {
		t.Run(name, func(t *testing.T) {
			response, _ := callCreateOrder(t, createOrderParams(func(p map[string]any) {
				p["unknownField"] = "dropped"
				p["confirmationToken"] = strings.Repeat("가", 128)
			}), tc.output)
			if tc.wantInternal {
				if response.Error == nil || response.Error.Code != appsdk.CodeInternal {
					t.Fatalf("expected internal error, got %+v", response.Error)
				}
				return
			}
			if response.Error != nil {
				t.Fatalf("unexpected error: %+v", response.Error)
			}
			var out map[string]any
			if err := json.Unmarshal(response.Result, &out); err != nil {
				t.Fatal(err)
			}
			result, _ := out["result"].(map[string]any)
			if out["retryable"] != tc.wantRetryable || out["duplicate"] != tc.wantDuplicate || result["success"] != false {
				t.Fatalf("expected retryable=%v duplicate=%v result.success=false, got %s", tc.wantRetryable, tc.wantDuplicate, response.Result)
			}
			for _, key := range []string{"requiresConfirmation", "confirmationToken", "confirmationExpiresAt", "summaryText", "order"} {
				if _, present := out[key]; present {
					t.Fatalf("expected unset %s to be omitted, got %s", key, response.Result)
				}
			}
		})
	}
}

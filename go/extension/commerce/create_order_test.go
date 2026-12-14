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

func TestCreateOrderRejectsStructuralErrorsBeforeHandler(t *testing.T) {
	cases := map[string]func(map[string]any){
		"no items":        func(p map[string]any) { p["items"] = []any{} },
		"zero quantity":   func(p map[string]any) { p["items"] = []any{map[string]any{"productId": "p1", "quantity": 0}} },
		"empty productId": func(p map[string]any) { p["items"] = []any{map[string]any{"productId": "", "quantity": 1}} },
		"no orderer":      func(p map[string]any) { delete(p, "orderer") },
		"empty phone":     func(p map[string]any) { p["orderer"] = map[string]any{"name": "buyer", "phone": ""} },
		"empty zipcode": func(p map[string]any) {
			p["receiver"] = map[string]any{"name": "receiver", "phone": "01000000000", "zipcode": "", "address1": "street"}
		},
		"no method":  func(p map[string]any) { p["payment"] = map[string]any{"depositorName": "buyer"} },
		"long token": func(p map[string]any) { p["confirmationToken"] = strings.Repeat("가", 129) },
		"long key":   func(p map[string]any) { p["idempotencyKey"] = strings.Repeat("k", 129) },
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

func TestCreateOrderNormalizesHandlerOutput(t *testing.T) {
	failed, retryable := false, true
	cases := map[string]struct {
		output        *commerce.CreateOrderOutput
		wantInternal  bool
		wantRetryable bool
	}{
		"unset flags emitted as false": {output: &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.CreateOrderReasonCodeOutOfStock}},
		"ambiguous is never retryable": {output: &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.CreateOrderReasonCodeAmbiguous, Retryable: &retryable}},
		"nil output is an error":       {wantInternal: true},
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
			if out["retryable"] != tc.wantRetryable || out["duplicate"] != false || result["success"] != false {
				t.Fatalf("expected retryable=%v, duplicate and result.success false, got %s", tc.wantRetryable, response.Result)
			}
			for _, key := range []string{"requiresConfirmation", "confirmationToken", "confirmationExpiresAt", "summaryText", "order"} {
				if _, present := out[key]; present {
					t.Fatalf("expected unset %s to be omitted, got %s", key, response.Result)
				}
			}
		})
	}
}

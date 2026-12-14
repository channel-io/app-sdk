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
		"payment":  map[string]any{"method": commerce.PaymentMethodBankTransfer},
	}
	mutate(params)
	raw, _ := json.Marshal(params)
	return raw
}

func callCreateOrder(t *testing.T, params json.RawMessage, called *bool) appsdk.FunctionResponse {
	t.Helper()
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(commerce.Extension().CreateOrder(func(context.Context, appsdk.Context, *commerce.CreateOrderInput) (*commerce.CreateOrderOutput, error) {
		*called = true
		failed := false
		return &commerce.CreateOrderOutput{Result: &commerce.ResultBody{Success: &failed}, ReasonCode: commerce.ReasonCodeOutOfStock}, nil
	})); err != nil {
		t.Fatal(err)
	}
	return app.HandleRequest(context.Background(), appsdk.FunctionRequest{Method: commerce.FunctionCreateOrder, Params: params})
}

func TestCreateOrderRejectsStructuralErrorsBeforeHandler(t *testing.T) {
	cases := map[string]func(map[string]any){
		"no items":      func(p map[string]any) { p["items"] = []any{} },
		"zero quantity": func(p map[string]any) { p["items"] = []any{map[string]any{"productId": "p1", "quantity": 0}} },
		"no orderer":    func(p map[string]any) { delete(p, "orderer") },
		"no method":     func(p map[string]any) { p["payment"] = map[string]any{"depositorName": "buyer"} },
		"long token":    func(p map[string]any) { p["confirmationToken"] = strings.Repeat("가", 129) },
	}
	for name, mutate := range cases {
		t.Run(name, func(t *testing.T) {
			called := false
			response := callCreateOrder(t, createOrderParams(mutate), &called)
			if response.Error == nil || response.Error.Code != appsdk.CodeBadRequest || response.Error.Type != "invalidParams" || called {
				t.Fatalf("expected invalidParams before handler, got %+v (called=%v)", response.Error, called)
			}
		})
	}
}

func TestCreateOrderAlwaysEmitsRetryFlagsAndIgnoresUnknownFields(t *testing.T) {
	called := false
	response := callCreateOrder(t, createOrderParams(func(p map[string]any) {
		p["unknownField"] = "dropped"
		p["confirmationToken"] = strings.Repeat("가", 128)
	}), &called)
	if response.Error != nil || !called {
		t.Fatalf("unexpected error: %+v (called=%v)", response.Error, called)
	}
	var out map[string]any
	if err := json.Unmarshal(response.Result, &out); err != nil {
		t.Fatal(err)
	}
	result, _ := out["result"].(map[string]any)
	if out["retryable"] != false || out["duplicate"] != false || result["success"] != false || out["reasonCode"] != "OUT_OF_STOCK" {
		t.Fatalf("expected retryable/duplicate/result.success false emitted, got %s", response.Result)
	}
	for _, key := range []string{"requiresConfirmation", "confirmationToken", "confirmationExpiresAt", "summaryText", "order"} {
		if _, present := out[key]; present {
			t.Fatalf("expected unset %s to be omitted, got %s", key, response.Result)
		}
	}
}

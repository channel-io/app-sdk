package commerce_test

import (
	"context"
	"encoding/json"
	"reflect"
	"testing"

	"github.com/channel-io/app-sdk/go/appsdk"
	"github.com/channel-io/app-sdk/go/extension/commerce"
	"github.com/channel-io/app-sdk/go/extension/schemaregistry"
)

func zero[TIn any, TOut any]() appsdk.TypedHandlerFunc[TIn, TOut] {
	return func(context.Context, appsdk.Context, *TIn) (*TOut, error) {
		return new(TOut), nil
	}
}

func newExtension() appsdk.Extension {
	return commerce.Extension().
		GetAppConfigs(zero[commerce.GetAppConfigsInput, commerce.GetAppConfigsOutput]()).
		GetOrders(zero[commerce.GetOrdersInput, commerce.GetOrdersOutput]()).
		RequestCancelOrder(zero[commerce.CancelOrderInput, commerce.ActionResult]()).
		RequestReturnOrder(zero[commerce.ReturnOrderInput, commerce.ActionResult]()).
		AcceptReturnOrder(zero[commerce.AcceptReturnOrderInput, commerce.ActionResult]()).
		RequestExchangeOrder(zero[commerce.ExchangeOrderInput, commerce.ActionResult]()).
		GetExchangeableItems(zero[commerce.GetExchangeableItemsInput, commerce.GetExchangeableItemsOutput]()).
		ChangeShippingAddress(zero[commerce.ChangeShippingAddressInput, commerce.ActionResult]()).
		CreateOrder(zero[commerce.CreateOrderInput, commerce.CreateOrderOutput]()).
		GetProducts(zero[commerce.GetProductsInput, commerce.GetProductsOutput]())
}

func TestExtensionRegistersFunctions(t *testing.T) {
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(newExtension()); err != nil {
		t.Fatal(err)
	}

	if got := len(app.Methods()); got != 10 {
		t.Fatalf("expected 10 methods, got %d", got)
	}

	targets := app.AutoRegisterTargets()
	if len(targets) != 1 || targets[0].Name != commerce.ExtensionName || targets[0].SystemVersion != commerce.SystemVersion {
		t.Fatalf("unexpected auto-register targets: %+v", targets)
	}
}

func TestSchemasMatchCanonicalRegistry(t *testing.T) {
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(newExtension()); err != nil {
		t.Fatal(err)
	}

	// app.Schemas() preserves registration order (see newExtension).
	names := []string{
		commerce.FunctionGetAppConfigs,
		commerce.FunctionGetOrders,
		commerce.FunctionRequestCancelOrder,
		commerce.FunctionRequestReturnOrder,
		commerce.FunctionAcceptReturnOrder,
		commerce.FunctionRequestExchangeOrder,
		commerce.FunctionGetExchangeableItems,
		commerce.FunctionChangeShippingAddress,
		commerce.FunctionCreateOrder,
		commerce.FunctionGetProducts,
	}

	schemas := app.Schemas()
	if len(schemas) != len(names) {
		t.Fatalf("expected %d schemas, got %d", len(names), len(schemas))
	}
	for i, name := range names {
		want, ok := schemaregistry.Schema(name)
		if !ok {
			t.Fatalf("missing canonical schema for %s", name)
		}
		if !reflect.DeepEqual(schemas[i], want) {
			t.Fatalf("commerce schema for %s drifted from canonical registry", name)
		}
	}
}

func TestGetOrdersUsesProtoJSONNames(t *testing.T) {
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(commerce.Extension().
		GetOrders(func(_ context.Context, _ appsdk.Context, _ *commerce.GetOrdersInput) (*commerce.GetOrdersOutput, error) {
			return &commerce.GetOrdersOutput{Orders: []*commerce.Order{{Id: "order-1", OrderedAt: 1}}}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{
		Method: commerce.FunctionGetOrders,
		Params: json.RawMessage(`{}`),
	})
	if res.Error != nil {
		t.Fatalf("unexpected error: %+v", res.Error)
	}
	var out map[string]any
	if err := json.Unmarshal(res.Result, &out); err != nil {
		t.Fatal(err)
	}
	orders, ok := out["orders"].([]any)
	if !ok || len(orders) != 1 {
		t.Fatalf("unexpected orders: %+v", out)
	}
	first := orders[0].(map[string]any)
	if first["id"] != "order-1" {
		t.Fatalf("expected protojson camelCase output, got %+v", out)
	}
}

func TestGetProductsKeepsZeroValuesAndOmitsUnsetFields(t *testing.T) {
	app := appsdk.New(appsdk.Options{AppID: "app"})
	price := 0.0
	managed, sellable, unmanaged := true, false, false
	if err := app.Use(commerce.Extension().
		GetProducts(func(_ context.Context, _ appsdk.Context, in *commerce.GetProductsInput) (*commerce.GetProductsOutput, error) {
			if in.GetLimit() != 20 {
				t.Fatalf("expected limit 20, got %d", in.GetLimit())
			}
			return &commerce.GetProductsOutput{
				Products: []*commerce.Product{{
					Id:                "product-1",
					Name:              "gift",
					Price:             &price,
					ProductCode:       "P000000Y",
					SellerProductCode: "SP-001",
					StockQuantity:     &price,
					Variants: []*commerce.ProductVariant{
						{Id: "variant-1", Price: &price},
						{Id: "variant-2", Price: &price, StockQuantity: &price, UseInventory: &managed, AvailableForSale: &sellable},
						{Id: "variant-3", Price: &price, UseInventory: &unmanaged},
					},
				}, {
					Id:   "product-2",
					Name: "plain",
				}},
				Next: "cursor-2",
			}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{
		Method: commerce.FunctionGetProducts,
		Params: json.RawMessage(`{"searchFilter":{"state":"active"},"limit":20}`),
	})
	if res.Error != nil {
		t.Fatalf("unexpected error: %+v", res.Error)
	}
	var out map[string]any
	if err := json.Unmarshal(res.Result, &out); err != nil {
		t.Fatal(err)
	}
	if out["next"] != "cursor-2" {
		t.Fatalf("expected next cursor, got %+v", out)
	}
	products, ok := out["products"].([]any)
	if !ok || len(products) != 2 {
		t.Fatalf("unexpected products: %+v", out)
	}
	first := products[0].(map[string]any)
	if first["stockQuantity"] != 0.0 {
		t.Fatalf("expected explicit whole-product zero stock kept, got %+v", first)
	}
	if first["id"] != "product-1" || first["price"] != 0.0 {
		t.Fatalf("expected protojson camelCase output with zero price kept, got %+v", first)
	}
	if first["productCode"] != "P000000Y" || first["sellerProductCode"] != "SP-001" {
		t.Fatalf("expected productCode and sellerProductCode emitted on separate camelCase keys, got %+v", first)
	}
	for _, key := range []string{"state", "originalPrice", "images", "categories", "tags"} {
		if _, present := first[key]; present {
			t.Fatalf("expected unset %s to be omitted, got %+v", key, first)
		}
	}
	plain := products[1].(map[string]any)
	if _, present := plain["stockQuantity"]; present {
		t.Fatalf("expected unknown product stock omitted, got %+v", plain)
	}
	if _, present := plain["sellerProductCode"]; present {
		t.Fatalf("expected unset sellerProductCode to be omitted, got %+v", plain)
	}
	variant := first["variants"].([]any)[0].(map[string]any)
	if variant["price"] != 0.0 {
		t.Fatalf("expected zero variant price kept, got %+v", variant)
	}
	for _, key := range []string{"stockQuantity", "useInventory", "availableForSale"} {
		if _, present := variant[key]; present {
			t.Fatalf("expected unset %s to be omitted, got %+v", key, variant)
		}
	}
	soldOut := first["variants"].([]any)[1].(map[string]any)
	if soldOut["stockQuantity"] != 0.0 {
		t.Fatalf("expected zero stockQuantity kept (sold out), got %+v", soldOut)
	}
	if soldOut["useInventory"] != true || soldOut["availableForSale"] != false {
		t.Fatalf("expected useInventory true and explicit availableForSale false kept, got %+v", soldOut)
	}
	unmanagedVariant := first["variants"].([]any)[2].(map[string]any)
	if unmanagedVariant["useInventory"] != false {
		t.Fatalf("expected explicit useInventory false kept, got %+v", unmanagedVariant)
	}
}

func TestOrderClaimabilityAndDescriptionRequiredSerialize(t *testing.T) {
	notPartial := false
	required := true
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(commerce.Extension().
		GetAppConfigs(func(_ context.Context, _ appsdk.Context, _ *commerce.GetAppConfigsInput) (*commerce.GetAppConfigsOutput, error) {
			return &commerce.GetAppConfigsOutput{AppCapabilities: &commerce.AppCapabilities{
				RequestCancelOrderOptions: &commerce.OperationOptions{
					FieldConfigs: map[string]*commerce.FieldConfig{
						"reason.type": {Type: "enum", AllowedValues: []*commerce.AllowedValue{
							{Value: "change_mind", Label: "Changed mind"},
							{Value: "etc", Label: "Other", DescriptionRequired: &required},
						}},
					},
				},
			}}, nil
		}).
		GetOrders(func(_ context.Context, _ appsdk.Context, _ *commerce.GetOrdersInput) (*commerce.GetOrdersOutput, error) {
			return &commerce.GetOrdersOutput{Orders: []*commerce.Order{
				{Id: "unjudged"},
				{Id: "whole-only", Claimability: &commerce.OrderClaimability{
					PartialCancelable:          &notPartial,
					NonPartialCancelableReason: "unpaid orders cancel as a whole",
				}},
			}}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	call := func(method string) map[string]any {
		res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{Method: method, Params: json.RawMessage(`{}`)})
		if res.Error != nil {
			t.Fatalf("unexpected error: %+v", res.Error)
		}
		var out map[string]any
		if err := json.Unmarshal(res.Result, &out); err != nil {
			t.Fatal(err)
		}
		return out
	}

	orders := call(commerce.FunctionGetOrders)["orders"].([]any)
	if _, present := orders[0].(map[string]any)["claimability"]; present {
		t.Fatalf("expected unset claimability omitted, got %+v", orders[0])
	}
	got := orders[1].(map[string]any)["claimability"]
	want := map[string]any{"partialCancelable": false, "nonPartialCancelableReason": "unpaid orders cancel as a whole"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("expected explicit false kept under camelCase keys, got %+v", got)
	}

	values := call(commerce.FunctionGetAppConfigs)["appCapabilities"].(map[string]any)["requestCancelOrderOptions"].(map[string]any)["fieldConfigs"].(map[string]any)["reason.type"].(map[string]any)["allowedValues"].([]any)
	if _, present := values[0].(map[string]any)["descriptionRequired"]; present {
		t.Fatalf("expected unset descriptionRequired omitted, got %+v", values[0])
	}
	if values[1].(map[string]any)["descriptionRequired"] != true {
		t.Fatalf("expected descriptionRequired on etc, got %+v", values[1])
	}
}

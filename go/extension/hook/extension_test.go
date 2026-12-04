package hook

import (
	"context"
	"fmt"
	"strings"
	"testing"

	"github.com/channel-io/app-sdk/go/appsdk"
	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
	"google.golang.org/protobuf/types/known/structpb"
)

func TestOAuthFlowHookContracts(t *testing.T) {
	for _, kind := range []string{TypeOAuthBeforeAuthorization, TypeOAuthAfterAuthorization} {
		t.Run(kind, func(t *testing.T) {
			handler := StaticHooks(&Config{
				Type:               kind,
				ActionFunctionName: "hooks.oauth.flow",
				RedirectOrigins:    []string{"https://provider.example"},
			})
			response, err := handler(context.Background(), appsdk.Context{}, &GetHooksRequest{})
			if err != nil || len(response.Hooks) != 1 || response.Hooks[0].RedirectOrigins[0] != "https://provider.example" {
				t.Fatalf("unexpected flow hook metadata: response=%v err=%v", response, err)
			}
		})
	}
	for _, result := range []*OAuthFlowHookResult{
		{Type: OAuthFlowResultContinue},
		{Type: OAuthFlowResultContinue, Detail: proto.String("example-org")},
		{Type: OAuthFlowResultRedirect, Url: proto.String("https://provider.example/install")},
	} {
		if err := ValidateOAuthFlowHookResult(result); err != nil {
			t.Fatal(err)
		}
		encoded, err := protojson.Marshal(result)
		if err != nil {
			t.Fatal(err)
		}
		if result.Type == OAuthFlowResultContinue && strings.Contains(string(encoded), "url") {
			t.Fatalf("continue must not emit url: %s", encoded)
		}
		var decoded OAuthFlowHookResult
		if err := protojson.Unmarshal(encoded, &decoded); err != nil || !proto.Equal(result, &decoded) {
			t.Fatalf("result did not round trip: result=%v err=%v", result, err)
		}
	}
}

func TestStaticWebhookHooks(t *testing.T) {
	endpointToken := strings.Repeat("a", 32)
	handler := StaticHooks(&Config{
		Type:               TypeWebhookReceived,
		ActionFunctionName: "hooks.bcart.receive",
		SystemVersion:      "v1",
		TargetId:           "bcart.orders",
		Webhook: &WebhookConfig{
			EndpointToken: endpointToken,
		},
	})

	response, err := handler(context.Background(), appsdk.Context{}, &GetHooksRequest{})
	if err != nil {
		t.Fatalf("StaticHooks returned an error: %v", err)
	}
	if len(response.Hooks) != 1 {
		t.Fatalf("expected one hook, got %d", len(response.Hooks))
	}
	hook := response.Hooks[0]
	if hook.Type != TypeWebhookReceived || hook.TargetId != "bcart.orders" {
		t.Fatalf("unexpected webhook hook: %#v", hook)
	}
	if hook.Webhook == nil || hook.Webhook.EndpointToken != endpointToken {
		t.Fatalf("expected webhook endpoint token %q, got %#v", endpointToken, hook.Webhook)
	}
}

func TestStaticManagerWebhookHooks(t *testing.T) {
	handler := StaticHooks(&Config{
		Type:               TypeWebhookReceived,
		ActionFunctionName: "hooks.provider.receive",
		SystemVersion:      "v1",
		TargetId:           "provider.events",
		Webhook: &WebhookConfig{
			ExecutionScope: WebhookExecutionScopeManager,
		},
	})

	response, err := handler(context.Background(), appsdk.Context{}, &GetHooksRequest{})
	if err != nil {
		t.Fatalf("StaticHooks returned an error: %v", err)
	}
	if len(response.Hooks) != 1 {
		t.Fatalf("expected one hook, got %d", len(response.Hooks))
	}
	webhook := response.Hooks[0].Webhook
	if webhook == nil || webhook.ExecutionScope != WebhookExecutionScopeManager || webhook.EndpointToken != "" {
		t.Fatalf("unexpected manager webhook config: %#v", webhook)
	}
}

func TestStaticTeamChatMessageCreatedHook(t *testing.T) {
	handler := StaticHooks(&Config{
		Type:               TypeTeamChatMessageCreated,
		ActionFunctionName: "linear.teamChatMessageCreated.handle",
		SystemVersion:      "v1",
	})

	response, err := handler(context.Background(), appsdk.Context{}, &GetHooksRequest{})
	if err != nil {
		t.Fatalf("StaticHooks returned an error: %v", err)
	}
	if len(response.Hooks) != 1 || response.Hooks[0].Type != TypeTeamChatMessageCreated {
		t.Fatalf("unexpected TeamChat message hook: %#v", response.Hooks)
	}

	snapshot, err := structpb.NewStruct(map[string]any{
		"id":         "message-1",
		"channelId":  "channel-1",
		"chatId":     "group-1",
		"threadId":   "root-message-1",
		"personType": "manager",
		"personId":   "manager-1",
		"plainText":  "Ship the webhook path.",
	})
	if err != nil {
		t.Fatalf("failed to build Message snapshot: %v", err)
	}
	input := &TeamChatMessageCreatedInput{
		EventId:    "event-1",
		ChannelId:  "channel-1",
		GroupId:    "group-1",
		MessageId:  "message-1",
		OccurredAt: "2026-09-09T10:30:00Z",
		Snapshot:   snapshot,
	}
	result := &TeamChatMessageCreatedResult{
		HookHandlingResult: TeamChatMessageCreatedResultSucceeded,
		Terminal:           true,
	}
	if input.Snapshot.GetFields()["personId"].GetStringValue() != "manager-1" || result.HookHandlingResult != "succeeded" || !result.Terminal {
		t.Fatalf("unexpected TeamChat hook contract: input=%#v result=%#v", input, result)
	}
}

func TestOAuthHookScopes(t *testing.T) {
	for _, kind := range []string{TypeOAuthBeforeAuthorization, TypeOAuthAfterAuthorization, TypeOAuthConnected, TypeOAuthDisconnected} {
		for _, scope := range []*string{nil, proto.String("channel"), proto.String("manager"), proto.String("caller"), proto.String("")} {
			config := &Config{Type: kind, ActionFunctionName: "hooks.oauth.handle", AuthScope: scope}
			result, err := StaticHooks(config)(context.Background(), appsdk.Context{}, &GetHooksRequest{})
			valid := scope == nil || *scope == "channel" || *scope == "manager"
			if valid != (err == nil) {
				t.Fatalf("scope validation: kind=%s scope=%v err=%v", kind, scope, err)
			}
			if valid {
				encoded, err := protojson.Marshal(result)
				if err != nil {
					t.Fatal(err)
				}
				var decoded GetHooksResponse
				if err := protojson.Unmarshal(encoded, &decoded); err != nil || !proto.Equal(result, &decoded) {
					t.Fatalf("scope round trip failed: %v", err)
				}
				if scope == nil && strings.Contains(string(encoded), "authScope") {
					t.Fatalf("shared scope must stay omitted: %s", encoded)
				}
			}
		}
	}
	_, err := StaticHooks(&Config{Type: TypeConfigSaved, ActionFunctionName: "hooks.config.handle", AuthScope: proto.String("channel")})(context.Background(), appsdk.Context{}, &GetHooksRequest{})
	if err == nil {
		t.Fatal("non-OAuth hook must reject authScope")
	}
}

func TestOAuthHookUniqueness(t *testing.T) {
	type testCase struct {
		name  string
		hooks []*Config
		valid bool
	}
	var tests []testCase
	var distinct []*Config
	for _, kind := range []string{TypeOAuthBeforeAuthorization, TypeOAuthAfterAuthorization, TypeOAuthConnected, TypeOAuthDisconnected} {
		for _, scope := range []*string{nil, proto.String("channel"), proto.String("manager")} {
			first := &Config{Type: kind, AuthScope: scope, ActionFunctionName: "hooks.oauth.first"}
			second := &Config{Type: kind, AuthScope: scope, ActionFunctionName: "hooks.oauth.second"}
			tests = append(tests, testCase{kind + "/" + first.GetAuthScope(), []*Config{first, second}, false})
			distinct = append(distinct, first)
		}
	}
	webhook := &Config{Type: TypeWebhookReceived, TargetId: "provider.events", ActionFunctionName: "hooks.webhook.handle"}
	tests = append(tests, testCase{"distinct OAuth keys and unrelated registrations", append(distinct, webhook, webhook), true})
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := StaticHooks(tt.hooks...)(context.Background(), appsdk.Context{}, &GetHooksRequest{})
			if (err == nil) != tt.valid {
				t.Errorf("StaticHooks error=%v, valid=%v", err, tt.valid)
			}
			response, _ := callGetHooks(t, func(context.Context, appsdk.Context, *GetHooksRequest) (*GetHooksResponse, error) {
				return &GetHooksResponse{Hooks: tt.hooks}, nil
			})
			if (response.Error == nil) != tt.valid {
				t.Errorf("GetHooks error=%v, valid=%v", response.Error, tt.valid)
			}
		})
	}
}

func TestOAuthDisplayValidation(t *testing.T) {
	for _, kind := range []string{TypeOAuthBeforeAuthorization, TypeOAuthAfterAuthorization, TypeOAuthConnected} {
		config := &Config{Type: kind, ActionFunctionName: "hook", Display: &OAuthStepDisplay{Title: "Install", Icon: proto.String(OAuthStepIconInstallation)}}
		_, err := StaticHooks(config)(context.Background(), appsdk.Context{}, &GetHooksRequest{})
		if (err == nil) != (kind != TypeOAuthConnected) {
			t.Fatalf("unexpected validation for %s: %v", kind, err)
		}
		config.Display.Title = strings.Repeat("x", 81)
		if _, err := StaticHooks(config)(context.Background(), appsdk.Context{}, &GetHooksRequest{}); err == nil {
			t.Fatal("accepted oversized title")
		}
	}
}

func TestOAuthResultValidation(t *testing.T) {
	for _, result := range []*OAuthFlowHookResult{
		{Type: OAuthFlowResultContinue, Detail: proto.String(strings.Repeat("x", 201))},
		{Type: OAuthFlowResultContinue, Url: proto.String("")},
		{Type: OAuthFlowResultRedirect, Url: proto.String("http://insecure.example")},
		{Type: OAuthFlowResultRedirect, Url: proto.String("https://user@provider.example")},
		{Type: "action_required"}, nil,
	} {
		if ValidateOAuthFlowHookResult(result) == nil {
			t.Fatalf("accepted invalid action: %v", result)
		}
	}
}

func TestIncludeConfigFields(t *testing.T) {
	uninstalled := func(fields []string) *Config {
		return &Config{Type: TypeAppUninstalled, ActionFunctionName: "hooks.app.uninstalled", IncludeConfigFields: fields}
	}
	many := func(n int) []string {
		fields := make([]string, n)
		for i := range fields {
			fields[i] = fmt.Sprintf("field%d", i)
		}
		return fields
	}
	for _, fields := range [][]string{nil, {}, {"apiKey"}, {"apiKey", "botToken"}, {strings.Repeat("k", 255)}, many(32)} {
		result, err := StaticHooks(uninstalled(fields))(context.Background(), appsdk.Context{}, &GetHooksRequest{})
		if err != nil {
			t.Fatalf("includeConfigFields %q: %v", fields, err)
		}
		encoded, err := protojson.Marshal(result)
		if err != nil {
			t.Fatal(err)
		}
		if len(fields) > 0 && !strings.Contains(string(encoded), `"includeConfigFields":[`) {
			t.Fatalf("includeConfigFields is not serialized as camelCase: %s", encoded)
		}
	}
	for _, fields := range [][]string{{""}, {" apiKey"}, {"apiKey "}, {"\tapiKey"}, {strings.Repeat("k", 256)}, many(33), {"apiKey", "apiKey"}} {
		if _, err := StaticHooks(uninstalled(fields))(context.Background(), appsdk.Context{}, &GetHooksRequest{}); err == nil {
			t.Fatalf("accepted invalid includeConfigFields %q", fields)
		}
	}
	for _, kind := range []string{TypeAppInstalled, TypeConfigSaved, TypeConfigDeleted, TypeCommandToggle, TypeWidgetInstalled, TypeWidgetUninstalled, TypeWebhookReceived, TypeOAuthConnected, TypeOAuthDisconnected, TypeOAuthBeforeAuthorization, TypeOAuthAfterAuthorization, "userChat.opened", TypeTeamChatMessageCreated} {
		config := &Config{Type: kind, ActionFunctionName: "hooks.handle"}
		if _, err := StaticHooks(config)(context.Background(), appsdk.Context{}, &GetHooksRequest{}); err != nil {
			t.Fatalf("%s: %v", kind, err)
		}
		config.IncludeConfigFields = []string{"apiKey"}
		if _, err := StaticHooks(config)(context.Background(), appsdk.Context{}, &GetHooksRequest{}); err == nil {
			t.Fatalf("%s accepted includeConfigFields", kind)
		}
	}
}

package messaging_test

import (
	"context"
	"encoding/json"
	"slices"
	"testing"

	"github.com/channel-io/app-sdk/go/appsdk"
	"github.com/channel-io/app-sdk/go/extension/messaging"
)

func TestExtensionRegistersProtoHandlers(t *testing.T) {
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(messaging.Extension().
		InboxOnMediumMessageCreated(func(_ context.Context, _ appsdk.Context, in *messaging.OnMediumMessageCreatedInput) (*messaging.OnMediumMessageCreatedOutput, error) {
			if in.GetUserChat().GetId() != "user-chat-1" {
				t.Fatalf("unexpected user chat id: %s", in.GetUserChat().GetId())
			}
			if in.GetUserChat().GetVersion() != 5 {
				t.Fatalf("expected protobuf JSON uint64 string to decode, got %d", in.GetUserChat().GetVersion())
			}
			want := []messaging.MessageOption{messaging.MessageOptionPrivate, messaging.MessageOptionDoNotTriggerAlf}
			if got := in.GetMessage().GetOptions(); !slices.Equal(got, want) {
				t.Fatalf("unexpected message options: %v", got)
			}
			errorCode := int32(91999)
			return &messaging.OnMediumMessageCreatedOutput{
				SendResult: &messaging.SendResult{SendState: "failed", ErrorCode: &errorCode},
			}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	if !app.HasMethod(messaging.FunctionInboxOnMediumMessageCreated) {
		t.Fatalf("unexpected methods: %v", app.Methods())
	}
	targets := app.AutoRegisterTargets()
	if len(targets) != 1 || targets[0].Name != messaging.ExtensionName {
		t.Fatalf("unexpected targets: %+v", targets)
	}

	schemas := app.Schemas()
	if got := schemas[0].InputSchema["type"]; got != "object" {
		t.Fatalf("expected proto schema to stay object-shaped, got %v", schemas[0].InputSchema)
	}

	res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{
		Method: messaging.FunctionInboxOnMediumMessageCreated,
		Params: json.RawMessage(`{
			"userChat": {
				"id": "user-chat-1",
				"channelId": "channel-1",
				"userId": "user-1",
				"mediumType": "app",
				"mediumTopicKey": "topic-1",
				"version": "5"
			},
			"message": {
				"id": "message-1",
				"channelId": "channel-1",
				"chatType": "userChat",
				"chatId": "user-chat-1",
				"personType": "user",
				"personId": "user-1",
				"language": "ko",
				"createdAt": "2026-04-09T11:47:05Z",
				"options": ["MESSAGE_OPTION_PRIVATE", "MESSAGE_OPTION_DO_NOT_TRIGGER_ALF"],
				"writingType": "WRITING_TYPE_STANDARD"
			}
		}`),
	})
	if res.Error != nil {
		t.Fatalf("unexpected error: %+v", res.Error)
	}
	var out map[string]any
	if err := json.Unmarshal(res.Result, &out); err != nil {
		t.Fatal(err)
	}
	sendResult := out["sendResult"].(map[string]any)
	if sendResult["sendState"] != "failed" {
		t.Fatalf("unexpected result: %s", string(res.Result))
	}
	if sendResult["errorCode"] != float64(91999) {
		t.Fatalf("unexpected result: %s", string(res.Result))
	}
}

// Channel sends alfSessionId only when the message has one, so apps must be able to
// tell an absent ID from an empty one.
func TestMessageInputDecodesOptionalAlfSessionID(t *testing.T) {
	var alf *messaging.Alf
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(messaging.Extension().
		InboxOnMediumMessageCreated(func(_ context.Context, _ appsdk.Context, in *messaging.OnMediumMessageCreatedInput) (*messaging.OnMediumMessageCreatedOutput, error) {
			alf = in.GetMessage().GetAlf()
			return &messaging.OnMediumMessageCreatedOutput{SendResult: &messaging.SendResult{SendState: "succeeded"}}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	decode := func(alfJSON string) *messaging.Alf {
		t.Helper()
		alf = nil
		res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{
			Method: messaging.FunctionInboxOnMediumMessageCreated,
			Params: json.RawMessage(`{
				"userChat": {"id": "user-chat-1", "channelId": "channel-1", "userId": "user-1", "mediumType": "app", "mediumTopicKey": "topic-1"},
				"message": {"id": "message-1", "alf": ` + alfJSON + `}
			}`),
		})
		if res.Error != nil {
			t.Fatalf("unexpected error: %+v", res.Error)
		}
		if alf == nil {
			t.Fatal("expected the message to carry alf")
		}
		return alf
	}

	const withoutID = `{"type": "ALF_MESSAGE_TYPE_UNSPECIFIED", "handlingId": "", "references": [], "mentionAlfAnswered": false}`
	const withID = `{"type": "ALF_MESSAGE_TYPE_UNSPECIFIED", "handlingId": "", "references": [], "mentionAlfAnswered": false, "alfSessionId": "session-1"}`

	if got := decode(withID).AlfSessionId; got == nil || *got != "session-1" {
		t.Fatalf("expected session-1, got %v", got)
	}
	if got := decode(withoutID).AlfSessionId; got != nil {
		t.Fatalf("expected no session ID, got %q", *got)
	}
}

// Channel sends protobuf JSON with default values included, so every message
// carries a numeric errorCode (0 when the message has no error).
func TestMessageInputsDecodeNumericErrorCode(t *testing.T) {
	var created, reason int32 = -1, -1
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(messaging.Extension().
		InboxOnMediumMessageCreated(func(_ context.Context, _ appsdk.Context, in *messaging.OnMediumMessageCreatedInput) (*messaging.OnMediumMessageCreatedOutput, error) {
			created = in.GetMessage().GetErrorCode()
			return &messaging.OnMediumMessageCreatedOutput{SendResult: &messaging.SendResult{SendState: "succeeded"}}, nil
		}).
		InboxGetMediumMessageErrorReason(func(_ context.Context, _ appsdk.Context, in *messaging.InboxGetMediumMessageErrorReasonInput) (*messaging.InboxGetMediumMessageErrorReasonOutput, error) {
			reason = in.GetMessage().GetErrorCode()
			return &messaging.InboxGetMediumMessageErrorReasonOutput{ErrorMessage: "blocked by provider"}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	for method, errorCode := range map[string]string{
		messaging.FunctionInboxOnMediumMessageCreated:      "0",
		messaging.FunctionInboxGetMediumMessageErrorReason: "91001",
	} {
		res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{
			Method: method,
			Params: json.RawMessage(`{
				"userChat": {"id": "user-chat-1", "channelId": "channel-1", "userId": "user-1", "mediumType": "app", "mediumTopicKey": "topic-1"},
				"message": {"id": "message-1", "channelId": "channel-1", "chatType": "userChat", "chatId": "user-chat-1",
					"personType": "manager", "personId": "manager-1", "language": "ko", "createdAt": "2026-12-16T05:24:15.244Z",
					"version": "0", "errorCode": ` + errorCode + `}
			}`),
		})
		if res.Error != nil {
			t.Fatalf("%s: unexpected error: %+v", method, res.Error)
		}
	}
	if created != 0 || reason != 91001 {
		t.Fatalf("unexpected error codes: created=%d reason=%d", created, reason)
	}
}

func TestInboxGetWritingTypesDecodesUserAndContacts(t *testing.T) {
	var got *messaging.InboxGetWritingTypesInput
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(messaging.Extension().
		InboxOnMediumMessageCreated(func(context.Context, appsdk.Context, *messaging.OnMediumMessageCreatedInput) (*messaging.OnMediumMessageCreatedOutput, error) {
			return &messaging.OnMediumMessageCreatedOutput{}, nil
		}).
		InboxGetWritingTypes(func(_ context.Context, _ appsdk.Context, in *messaging.InboxGetWritingTypesInput) (*messaging.InboxGetWritingTypesOutput, error) {
			got = in
			return &messaging.InboxGetWritingTypesOutput{}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{
		Method: messaging.FunctionInboxGetWritingTypes,
		Params: json.RawMessage(`{
			"userChat": {"id": "user-chat-1", "channelId": "channel-1", "userId": "user-1", "mediumType": "app", "mediumTopicKey": "topic-1"},
			"user": {"id": "user-1", "channelId": "channel-1", "createdAt": "2026-01-02T03:04:05Z", "version": "12"},
			"contacts": [
				{"id": "contact-b", "channelId": "channel-1", "userId": "user-1", "userType": "member", "mediumType": "app",
					"mediumId": "app-1", "address": "integration-b-user", "lastSeenAt": "2026-12-16T05:00:00Z",
					"createdAt": "2026-01-02T03:04:05Z", "updatedAt": "2026-12-01T00:00:00Z", "userVersion": "12", "version": "3"},
				{"id": "contact-a", "channelId": "channel-1", "userId": "user-1", "userType": "member", "mediumType": "app",
					"mediumId": "app-1", "address": "integration-a-user",
					"createdAt": "2026-01-02T03:04:05Z", "updatedAt": "2026-12-01T00:00:00Z", "userVersion": "12", "version": "1"}
			]
		}`),
	})
	if res.Error != nil {
		t.Fatalf("unexpected error: %+v", res.Error)
	}
	if got.GetUser().GetId() != "user-1" {
		t.Fatalf("unexpected user: %v", got.GetUser())
	}
	contacts := got.GetContacts()
	if len(contacts) != 2 || contacts[0].GetAddress() != "integration-b-user" || contacts[1].GetAddress() != "integration-a-user" {
		t.Fatalf("contacts must keep the order sent: %v", contacts)
	}
	if contacts[0].GetVersion() != 3 || contacts[1].GetLastSeenAt() != "" {
		t.Fatalf("unexpected contact fields: %v", contacts)
	}
}

func TestInboxGetReplyModeIsCalledWithoutChannel(t *testing.T) {
	var channelID = "unset"
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(messaging.Extension().
		InboxOnMediumMessageCreated(func(context.Context, appsdk.Context, *messaging.OnMediumMessageCreatedInput) (*messaging.OnMediumMessageCreatedOutput, error) {
			return &messaging.OnMediumMessageCreatedOutput{}, nil
		}).
		InboxGetReplyMode(func(_ context.Context, ctx appsdk.Context, _ *messaging.InboxGetReplyModeInput) (*messaging.InboxGetReplyModeOutput, error) {
			channelID = ctx.Channel.ID
			return &messaging.InboxGetReplyModeOutput{ReplyMode: messaging.ReplyModeSingle}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	var req appsdk.FunctionRequest
	if err := json.Unmarshal([]byte(`{
		"method": "extension.messaging.inbox.getReplyMode",
		"params": {},
		"context": {"caller": {"type": "system"}}
	}`), &req); err != nil {
		t.Fatal(err)
	}
	res := app.HandleRequest(context.Background(), req)
	if res.Error != nil {
		t.Fatalf("unexpected error: %+v", res.Error)
	}
	if channelID != "" {
		t.Fatalf("expected no channel, got %q", channelID)
	}
	if string(res.Result) != `{"replyMode":"single"}` {
		t.Fatalf("unexpected result: %s", res.Result)
	}
}

func TestPrebuiltValidateEntityAcceptsNullMediumTopicBuildKey(t *testing.T) {
	var got *messaging.PrebuiltValidateEntityInput
	app := appsdk.New(appsdk.Options{AppID: "app"})
	if err := app.Use(messaging.Extension().
		PrebuiltValidateEntity(func(_ context.Context, _ appsdk.Context, in *messaging.PrebuiltValidateEntityInput) (*messaging.PrebuiltValidateEntityOutput, error) {
			got = in
			return &messaging.PrebuiltValidateEntityOutput{EntityType: in.GetEntityType(), EntityId: in.GetEntityId()}, nil
		}),
	); err != nil {
		t.Fatal(err)
	}

	res := app.HandleRequest(context.Background(), appsdk.FunctionRequest{
		Method: messaging.FunctionPrebuiltValidateEntity,
		Params: json.RawMessage(`{
			"message": {
				"blocks": [{"type": "text", "value": "Spring sale starts today"}],
				"buttons": [],
				"files": [{"url": "https://cdn.example.com/sale.png", "mime": "image/png", "fileName": "sale.png"}]
			},
			"entityType": "campaign",
			"entityId": "campaign-1",
			"mediumTopicBuildKey": null,
			"campaign": {"id": "campaign-1", "name": "Spring sale"},
			"campaignMsg": {"id": "campaign-msg-1", "campaignId": "campaign-1"}
		}`),
	})
	if res.Error != nil {
		t.Fatalf("unexpected error: %+v", res.Error)
	}
	if got.GetMediumTopicBuildKey() != "" {
		t.Fatalf("expected empty mediumTopicBuildKey, got %q", got.GetMediumTopicBuildKey())
	}
	// Prebuilt Functions receive only the content of a message being written, without chat metadata.
	if msg := got.GetMessage(); msg.GetId() != "" || len(msg.GetBlocks()) != 1 || msg.GetFiles()[0].GetFileName() != "sale.png" {
		t.Fatalf("unexpected message: %v", msg)
	}
	if got.GetCampaign().GetFields()["id"].GetStringValue() != "campaign-1" || got.GetOneTimeMsg() != nil {
		t.Fatalf("unexpected snapshots: campaign=%v oneTimeMsg=%v", got.GetCampaign(), got.GetOneTimeMsg())
	}
}

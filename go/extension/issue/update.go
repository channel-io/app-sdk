package issue

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/channel-io/app-sdk/go/appsdk"
	"github.com/channel-io/app-sdk/go/extension/schemaregistry"
	sdkv1 "github.com/channel-io/app-sdk/go/internal/gen/channel/app/sdk/v1"
	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
)

const FunctionGetUpdateSchema = "extension.issue.core.getUpdateSchema"
const FunctionUpdateIssue = "extension.issue.core.updateIssue"

type UpdateFormField = sdkv1.IssueUpdateFormField
type UpdateFieldPatch = sdkv1.IssueUpdateFieldPatch
type GetUpdateSchemaRequest = sdkv1.IssueGetUpdateSchemaInput
type GetUpdateSchemaResponse = sdkv1.IssueGetUpdateSchemaOutput
type UpdateIssueRequest = sdkv1.IssueUpdateIssueInput
type UpdateIssueResponse = sdkv1.IssueUpdateIssueOutput

func (b *ExtensionBuilder) GetUpdateSchema(handler appsdk.TypedHandlerFunc[GetUpdateSchemaRequest, GetUpdateSchemaResponse]) *ExtensionBuilder {
	b.base.Func(FunctionGetUpdateSchema, schemaregistry.Append(FunctionGetUpdateSchema, handleUpdate(handler, false))...)
	return b
}

func (b *ExtensionBuilder) UpdateIssue(handler appsdk.TypedHandlerFunc[UpdateIssueRequest, UpdateIssueResponse]) *ExtensionBuilder {
	b.base.Func(FunctionUpdateIssue, schemaregistry.Append(FunctionUpdateIssue, handleUpdate(handler, true))...)
	return b
}

func handleUpdate[In, Out any](handler appsdk.TypedHandlerFunc[In, Out], update bool) appsdk.FunctionOption {
	return appsdk.RawHandler(func(ctx context.Context, fnCtx appsdk.Context, params json.RawMessage) (json.RawMessage, error) {
		invalid := func() (json.RawMessage, error) {
			return nil, appsdk.NewError(appsdk.CodeBadRequest, "invalidInput", "Invalid Issue function input", map[string]string{"type": "invalidInput", "message": "Invalid Issue function input"})
		}
		var input map[string]any
		if json.Unmarshal(params, &input) != nil || input == nil {
			return invalid()
		}
		known := map[string]any{}
		keys := []string{"issueId", "page"}
		if update {
			keys = []string{"issueId", "accountRef", "stateToken", "requestId", "recoveryOnly", "title", "description", "fields"}
		}
		for _, key := range keys {
			if value, ok := input[key]; ok {
				known[key] = value
			}
		}
		issueID, ok := known["issueId"].(string)
		if !ok || !hasIssueText(issueID) {
			return invalid()
		}
		if update {
			if !validUpdateInput(known) {
				return invalid()
			}
		} else if value, ok := known["page"]; ok {
			page, ok := value.(map[string]any)
			if !ok || len(page) != 2 {
				return invalid()
			}
			key, k := page["key"].(string)
			since, s := page["since"].(string)
			if !k || !s || !hasIssueText(key) || !hasIssueText(since) {
				return invalid()
			}
		}
		data, err := json.Marshal(known)
		if err != nil {
			return invalid()
		}
		var in In
		if protojson.Unmarshal(data, any(&in).(proto.Message)) != nil {
			return invalid()
		}
		output, err := handler(ctx, fnCtx, &in)
		if err != nil {
			return nil, err
		}
		if output == nil {
			return nil, errors.New("issue handler returned nil response")
		}
		return (&issueResult{response: any(output).(proto.Message)}).MarshalSDKResult()
	})
}

func validUpdateInput(known map[string]any) bool {
	account, ok := known["accountRef"].(string)
	if !ok || !hasIssueText(account) {
		return false
	}
	token, ok := known["stateToken"].(string)
	if !ok || !hasIssueText(token) {
		return false
	}
	requestID, ok := known["requestId"].(string)
	if !ok || !createRequestID.MatchString(requestID) {
		return false
	}
	recoveryOnly := false
	if value, ok := known["recoveryOnly"]; ok {
		b, ok := value.(bool)
		if !ok {
			return false
		}
		recoveryOnly = b
	}
	hasChange := false
	if value, ok := known["title"]; ok {
		title, ok := value.(string)
		if !ok || !hasIssueText(title) {
			return false
		}
		hasChange = true
	}
	if value, ok := known["description"]; ok {
		if _, ok := value.(string); !ok {
			return false
		}
		hasChange = true
	}
	if value, ok := known["fields"]; ok {
		fields, ok := value.([]any)
		if !ok || len(fields) == 0 {
			return false
		}
		seen := map[string]bool{}
		for _, entry := range fields {
			if !validUpdatePatch(entry, seen) {
				return false
			}
		}
		hasChange = true
	}
	return recoveryOnly || hasChange
}

func validUpdatePatch(entry any, seen map[string]bool) bool {
	patch, ok := entry.(map[string]any)
	if !ok {
		return false
	}
	for k := range patch {
		switch k {
		case "key", "value", "clear", "add", "remove":
		default:
			return false
		}
	}
	key, ok := patch["key"].(string)
	if !ok || key == "" || seen[key] || key == "title" || key == "description" || key == "state" {
		return false
	}
	seen[key] = true

	_, hasValue := patch["value"]
	clearVal, hasClear := patch["clear"]
	addVal, hasAdd := patch["add"]
	removeVal, hasRemove := patch["remove"]

	if hasClear {
		b, ok := clearVal.(bool)
		if !ok || !b {
			return false
		}
	}
	hasPatch := hasAdd || hasRemove
	modes := 0
	if hasValue {
		modes++
	}
	if hasClear {
		modes++
	}
	if hasPatch {
		modes++
	}
	if modes != 1 {
		return false
	}
	if hasValue {
		return validCreateValue(patch["value"])
	}
	if !hasPatch {
		return true
	}
	var addKind, removeKind string
	var addItems, removeItems []any
	if hasAdd {
		var ok bool
		addKind, addItems, ok = validUpdatePatchList(addVal)
		if !ok {
			return false
		}
	}
	if hasRemove {
		var ok bool
		removeKind, removeItems, ok = validUpdatePatchList(removeVal)
		if !ok {
			return false
		}
	}
	if hasAdd && hasRemove {
		if addKind != removeKind {
			return false
		}
		removed := map[any]bool{}
		for _, item := range removeItems {
			removed[item] = true
		}
		for _, item := range addItems {
			if removed[item] {
				return false
			}
		}
	}
	return true
}

func validUpdatePatchList(value any) (string, []any, bool) {
	items, ok := value.([]any)
	if !ok || len(items) == 0 {
		return "", nil, false
	}
	kind := ""
	seen := map[any]bool{}
	for _, item := range items {
		current := ""
		switch item.(type) {
		case string:
			current = "string"
		case float64:
			current = "number"
		default:
			return "", nil, false
		}
		if kind != "" && kind != current {
			return "", nil, false
		}
		if seen[item] {
			return "", nil, false
		}
		seen[item] = true
		kind = current
	}
	return kind, items, true
}

package issue

import (
	"context"
	"encoding/json"

	"github.com/channel-io/app-sdk/go/appsdk"
	"google.golang.org/protobuf/encoding/protojson"
)

// Repeated proto fields cannot distinguish omitted filters from [] or null.
// Only omission is a valid request for an unfiltered search.
func handleSearch(handler appsdk.TypedHandlerFunc[SearchIssuesRequest, SearchIssuesResponse]) appsdk.FunctionOption {
	return appsdk.RawHandler(func(ctx context.Context, fnCtx appsdk.Context, params json.RawMessage) (json.RawMessage, error) {
		invalid := func() (json.RawMessage, error) {
			return nil, appsdk.NewError(appsdk.CodeBadRequest, "invalidInput", "Invalid Issue function input", map[string]string{"type": "invalidInput", "message": "Invalid Issue function input"})
		}
		// Preserve HandleProto's empty request semantics, including top-level null.
		if len(params) == 0 || string(params) == "null" {
			params = json.RawMessage(`{}`)
		}
		var fields map[string]json.RawMessage
		if json.Unmarshal(params, &fields) != nil || fields == nil {
			return invalid()
		}
		// Match the TS schema: only canonical camelCase keys may reach protojson.
		known := make(map[string]json.RawMessage)
		for _, key := range []string{"query", "containerId", "since", "limit", "orderBy", "orderDirection", "assigneeIds", "states", "tagIds"} {
			if value, ok := fields[key]; ok {
				known[key] = value
			}
		}
		data, err := json.Marshal(known)
		if err != nil {
			return nil, err
		}
		var in SearchIssuesRequest
		if protojson.Unmarshal(data, &in) != nil {
			return invalid()
		}
		if fields["assigneeIds"] != nil && !validSearchFilter(in.AssigneeIds, 20, hasIssueText) ||
			fields["tagIds"] != nil && !validSearchFilter(in.TagIds, 20, hasIssueText) ||
			fields["states"] != nil && !validSearchFilter(in.States, 5, validSearchState) {
			return invalid()
		}
		out, err := handler(ctx, fnCtx, &in)
		if err != nil {
			return nil, err
		}
		if out == nil {
			return json.RawMessage(`{}`), nil
		}
		return (&issueResult{response: out}).MarshalSDKResult()
	})
}

func validSearchFilter(values []string, limit int, valid func(string) bool) bool {
	if len(values) == 0 || len(values) > limit {
		return false
	}
	seen := make(map[string]bool, len(values))
	for _, value := range values {
		if !valid(value) || seen[value] {
			return false
		}
		seen[value] = true
	}
	return true
}

func validSearchState(state string) bool {
	switch state {
	case "open", "unstarted", "started", "completed", "canceled":
		return true
	default:
		return false
	}
}

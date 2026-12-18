package hook

import (
	"fmt"
	"mime"
	"strings"
	"unicode/utf16"
	"unicode/utf8"
)

func validateHookMetadata(hooks []*Config) error {
	if err := validateOAuthHookMetadata(hooks); err != nil {
		return err
	}
	for i, config := range hooks {
		if err := validateIncludeConfigFields(config); err != nil {
			return fmt.Errorf("hook %d: %w", i, err)
		}
		switch config.GetWebhook().GetBodyDelivery() {
		case "", WebhookBodyDeliveryBody, WebhookBodyDeliveryReference:
		default:
			return fmt.Errorf("webhook.bodyDelivery must be body or reference")
		}
		response := config.GetWebhook().GetResponse()
		if response == nil {
			continue
		}
		if config.GetType() != TypeWebhookReceived {
			return fmt.Errorf("webhook.response is only supported for webhook.received")
		}
		if response.StatusCode < 200 || response.StatusCode > 299 {
			return fmt.Errorf("webhook.response.statusCode must be between 200 and 299")
		}
		mediaType, _, err := mime.ParseMediaType(response.ContentType)
		if err != nil || !utf8.ValidString(response.ContentType) || !strings.Contains(mediaType, "/") || strings.ContainsFunc(response.ContentType, func(c rune) bool { return c < 0x20 && c != '\t' || c == 0x7f }) {
			return fmt.Errorf("webhook.response.contentType must be a valid MIME type without invalid header characters")
		}
		if !utf8.ValidString(response.Body) || len(response.Body) > 64*1024 {
			return fmt.Errorf("webhook.response.body must be UTF-8 and at most 64 KiB")
		}
		if (response.StatusCode == 204 || response.StatusCode == 205) && response.Body != "" {
			return fmt.Errorf("webhook.response.body must be empty for status 204 or 205")
		}
	}
	return nil
}

func validateIncludeConfigFields(config *Config) error {
	fields := config.GetIncludeConfigFields()
	if len(fields) == 0 {
		return nil
	}
	if config.GetType() != TypeAppUninstalled {
		return fmt.Errorf("includeConfigFields is only supported for app.uninstalled")
	}
	if len(fields) > 32 {
		return fmt.Errorf("includeConfigFields must contain at most 32 field names")
	}
	seen := make(map[string]bool, len(fields))
	for _, field := range fields {
		// UTF-16 length matches the TypeScript schema's max(255).
		if field == "" || strings.TrimSpace(field) != field || len(utf16.Encode([]rune(field))) > 255 {
			return fmt.Errorf("includeConfigFields must contain non-empty names of at most 255 characters without leading or trailing whitespace")
		}
		if seen[field] {
			return fmt.Errorf("includeConfigFields must not contain duplicate field names")
		}
		seen[field] = true
	}
	return nil
}

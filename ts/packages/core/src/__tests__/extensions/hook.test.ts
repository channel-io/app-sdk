import { describe, expect, it } from "vitest";
import {
  GetHooksOutputSchema,
  HookConfigSchema,
  HookTypeSchema,
  OAuthFlowHookInputSchema,
  OAuthFlowHookResultSchema,
  TeamChatMessageCreatedHookInputSchema,
  WebhookBodyRefSchema,
  WebhookConfigSchema,
} from "../../extensions/hook.js";

const endpointToken = "a".repeat(32);

describe("GetHooksOutputSchema", () => {
  it.each([
    "oauth.beforeAuthorization",
    "oauth.afterAuthorization",
    "oauth.connected",
    "oauth.disconnected",
  ] as const)("rejects duplicate %s registrations for the same scope", (type) => {
    for (const authScope of [undefined, "channel", "manager"] as const) {
      const hook = { type, authScope, actionFunctionName: "hooks.oauth.first" };
      const result = GetHooksOutputSchema.safeParse({
        hooks: [hook, { ...hook, actionFunctionName: "hooks.oauth.second" }],
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(["hooks", 1]);
      }
    }
  });

  it("allows distinct OAuth type/scope keys and preserves unrelated registrations", () => {
    const hooks = [
      "oauth.beforeAuthorization",
      "oauth.afterAuthorization",
      "oauth.connected",
      "oauth.disconnected",
    ].flatMap((type) =>
      [undefined, "channel", "manager"].map((authScope) => ({
        type,
        authScope,
        actionFunctionName: "hooks.oauth.handle",
      }))
    );
    const webhook = {
      type: "webhook.received",
      targetId: "provider.events",
      actionFunctionName: "hooks.webhook.handle",
      webhook: { endpointToken },
    };
    expect(GetHooksOutputSchema.safeParse({ hooks: [...hooks, webhook, webhook] }).success).toBe(
      true
    );
  });
});

describe("HookConfigSchema", () => {
  it.each([
    "oauth.beforeAuthorization",
    "oauth.afterAuthorization",
    "oauth.connected",
    "oauth.disconnected",
  ] as const)("accepts shared and concrete %s hooks without widening the scope", (type) => {
    for (const authScope of [undefined, "channel", "manager"] as const) {
      const parsed = HookConfigSchema.parse({
        type,
        actionFunctionName: "hooks.oauth.handle",
        ...(authScope ? { authScope } : {}),
      });
      expect(parsed).toMatchObject({ type, ...(authScope ? { authScope } : {}) });
    }
    for (const authScope of ["caller", "", null, "user"]) {
      expect(
        HookConfigSchema.safeParse({ type, actionFunctionName: "hooks.oauth.handle", authScope })
          .success
      ).toBe(false);
    }
  });
  it("forbids OAuth scope on unrelated hooks", () => {
    expect(
      HookConfigSchema.safeParse({
        type: "config.saved",
        actionFunctionName: "hooks.config.handle",
        authScope: "channel",
      }).success
    ).toBe(false);
  });

  it.each(["oauth.beforeAuthorization", "oauth.afterAuthorization"] as const)(
    "accepts optional %s flow hooks with exact redirect origins",
    (type) => {
      const hook = {
        type,
        actionFunctionName: "hooks.oauth.flow",
        redirectOrigins: ["https://provider.example", "https://settings.example:8443"],
      };
      expect(HookConfigSchema.parse(hook)).toEqual(hook);
      expect(HookConfigSchema.parse({ ...hook, redirectOrigins: [] })).toEqual({
        ...hook,
        redirectOrigins: [],
      });
      // Go proto JSON omits empty repeated fields.
      expect(HookConfigSchema.parse({ type, actionFunctionName: hook.actionFunctionName })).toEqual(
        {
          type,
          actionFunctionName: hook.actionFunctionName,
          redirectOrigins: [],
        }
      );
    }
  );

  it.each([
    "http://provider.example",
    "https://*.example.com",
    "https://user:secret@provider.example",
    "https://provider.example/",
    "https://provider.example/path",
    "https://provider.example?next=1",
    "https://provider.example#fragment",
    "https://provider.example\\path",
    " https://provider.example",
    "https://PROVIDER.example",
    "https://provider.example:443",
  ])("rejects a non-origin redirect allowlist entry: %s", (origin) => {
    expect(
      HookConfigSchema.safeParse({
        type: "oauth.beforeAuthorization",
        actionFunctionName: "hooks.oauth.flow",
        redirectOrigins: [origin],
      }).success
    ).toBe(false);
  });

  it("rejects null redirectOrigins and origins on other hook types", () => {
    expect(
      HookConfigSchema.safeParse({
        type: "oauth.beforeAuthorization",
        actionFunctionName: "hooks.oauth.flow",
        redirectOrigins: null,
      }).success
    ).toBe(false);
    expect(
      HookConfigSchema.safeParse({
        type: "oauth.connected",
        actionFunctionName: "hooks.oauth.connected",
        redirectOrigins: [],
      }).success
    ).toBe(false);
  });

  it("accepts includeConfigFields on app.uninstalled, including empty and omitted lists", () => {
    const hook = { type: "app.uninstalled", actionFunctionName: "hooks.app.uninstalled" } as const;
    for (const includeConfigFields of [
      ["apiKey"],
      ["apiKey", "botToken"],
      [],
      ["k".repeat(255)],
      Array.from({ length: 32 }, (_, i) => `field${i}`),
    ]) {
      expect(HookConfigSchema.parse({ ...hook, includeConfigFields })).toEqual({
        ...hook,
        includeConfigFields,
      });
    }
    expect(HookConfigSchema.parse(hook)).toEqual(hook);
  });

  it.each([
    [""],
    [" apiKey"],
    ["apiKey "],
    ["\tapiKey"],
    ["k".repeat(256)],
    Array.from({ length: 33 }, (_, i) => `field${i}`),
    ["apiKey", "apiKey"],
    null,
    "apiKey",
  ])("rejects app.uninstalled includeConfigFields %j", (includeConfigFields) => {
    expect(
      HookConfigSchema.safeParse({
        type: "app.uninstalled",
        actionFunctionName: "hooks.app.uninstalled",
        includeConfigFields,
      }).success
    ).toBe(false);
  });

  it.each(HookTypeSchema.options.filter((type) => type !== "app.uninstalled"))(
    "rejects includeConfigFields on %s hooks",
    (type) => {
      const hook = {
        type,
        actionFunctionName: "hooks.handle",
        ...(type.startsWith("widget.") ? { targetId: "quick_actions" } : {}),
        ...(type === "webhook.received"
          ? { targetId: "provider.events", webhook: { endpointToken } }
          : {}),
      };
      expect(HookConfigSchema.safeParse(hook).success).toBe(true);
      expect(HookConfigSchema.safeParse({ ...hook, includeConfigFields: ["apiKey"] }).success).toBe(
        false
      );
    }
  );
  it.each(["oauth.connected", "oauth.disconnected"] as const)(
    "accepts %s lifecycle hooks with an action function and system version",
    (type) => {
      expect(
        HookConfigSchema.parse({
          type,
          actionFunctionName: "hooks.oauth.lifecycle",
          systemVersion: "v1",
        })
      ).toEqual({
        type,
        actionFunctionName: "hooks.oauth.lifecycle",
        systemVersion: "v1",
      });
    }
  );

  it.each([
    ["oauth.connected", { targetId: "provider.events" }],
    ["oauth.connected", { webhook: { endpointToken } }],
    ["oauth.disconnected", { targetId: "provider.events" }],
    ["oauth.disconnected", { webhook: { endpointToken } }],
  ] as const)("rejects forbidden OAuth lifecycle settings for %s: %j", (type, extra) => {
    expect(() =>
      HookConfigSchema.parse({
        type,
        actionFunctionName: "hooks.oauth.lifecycle",
        ...extra,
      })
    ).toThrow();
  });

  it("includes the exact OAuth lifecycle hook type literals", () => {
    expect(HookTypeSchema.options).toEqual(
      expect.arrayContaining(["oauth.connected", "oauth.disconnected"])
    );
  });

  it("accepts a teamChat.messageCreated hook without target metadata", () => {
    expect(
      HookConfigSchema.parse({
        type: "teamChat.messageCreated",
        actionFunctionName: "linear.teamChatMessageCreated.handle",
      })
    ).toEqual({
      type: "teamChat.messageCreated",
      actionFunctionName: "linear.teamChatMessageCreated.handle",
    });
  });

  it("rejects target metadata on teamChat.messageCreated hooks", () => {
    expect(() =>
      HookConfigSchema.parse({
        type: "teamChat.messageCreated",
        targetId: "linear.comments",
        actionFunctionName: "linear.teamChatMessageCreated.handle",
      })
    ).toThrow();
  });

  it("accepts an app-level public webhook hook", () => {
    expect(
      HookConfigSchema.parse({
        type: "webhook.received",
        targetId: "bcart.orders",
        actionFunctionName: "hooks.bcart.receive",
        systemVersion: "v1",
        webhook: {
          endpointToken,
        },
      })
    ).toEqual({
      type: "webhook.received",
      targetId: "bcart.orders",
      actionFunctionName: "hooks.bcart.receive",
      systemVersion: "v1",
      webhook: {
        endpointToken,
      },
    });
  });

  it("accepts a manager-scoped public webhook hook without an endpoint token", () => {
    expect(
      HookConfigSchema.parse({
        type: "webhook.received",
        targetId: "provider.events",
        actionFunctionName: "hooks.provider.receive",
        webhook: {
          executionScope: "manager",
        },
      })
    ).toEqual({
      type: "webhook.received",
      targetId: "provider.events",
      actionFunctionName: "hooks.provider.receive",
      webhook: {
        executionScope: "manager",
      },
    });
  });

  it("rejects endpoint tokens on manager-scoped webhook hooks", () => {
    expect(() =>
      HookConfigSchema.parse({
        type: "webhook.received",
        targetId: "provider.events",
        actionFunctionName: "hooks.provider.receive",
        webhook: {
          executionScope: "manager",
          endpointToken,
        },
      })
    ).toThrow();
  });

  it("rejects invalid webhook target IDs", () => {
    expect(() =>
      HookConfigSchema.parse({
        type: "webhook.received",
        targetId: "invalid target",
        actionFunctionName: "hooks.receive",
        webhook: { endpointToken },
      })
    ).toThrow();
  });

  it("rejects short webhook endpoint tokens", () => {
    expect(() =>
      HookConfigSchema.parse({
        type: "webhook.received",
        targetId: "valid.target",
        actionFunctionName: "hooks.receive",
        webhook: { endpointToken: "too-short" },
      })
    ).toThrow();
  });

  it("does not allow webhook settings on lifecycle hooks", () => {
    expect(() =>
      HookConfigSchema.parse({
        type: "app.installed",
        actionFunctionName: "hooks.lifecycle.install",
        webhook: {
          endpointToken,
        },
      })
    ).toThrow();
  });
});

describe("OAuth flow hook contracts", () => {
  it("accepts the platform flow envelope without introducing a settings URL", () => {
    const input = {
      flowId: "flow-1",
      resumeUrl: "https://app-store.example/oauth/resume?flowId=flow-1",
      expiresAt: "2026-09-17T12:30:00Z",
    };
    expect(OAuthFlowHookInputSchema.parse(input)).toEqual(input);
    expect(
      OAuthFlowHookInputSchema.safeParse({ ...input, settingsUrl: "https://desk.example" }).success
    ).toBe(false);
    expect(OAuthFlowHookInputSchema.safeParse({ ...input, expiresAt: "tomorrow" }).success).toBe(
      false
    );
  });

  it("accepts exactly continue or redirect results", () => {
    expect(OAuthFlowHookResultSchema.parse({ type: "continue" })).toEqual({ type: "continue" });
    expect(
      OAuthFlowHookResultSchema.parse({
        type: "redirect",
        url: "https://provider.example/install?state=opaque",
      })
    ).toEqual({
      type: "redirect",
      url: "https://provider.example/install?state=opaque",
    });
  });

  it.each([
    { type: "continue", url: "https://provider.example" },
    { type: "continue", completed: true },
    { type: "redirect" },
    { type: "redirect", url: "http://provider.example" },
    { type: "redirect", url: "https://user:secret@provider.example" },
    { type: "redirect", url: "/relative" },
    { type: "redirect", url: "https://provider.example", token: "secret" },
    { type: "completed" },
  ])("rejects malformed flow results: %j", (result) => {
    expect(OAuthFlowHookResultSchema.safeParse(result).success).toBe(false);
  });
});

describe("WebhookConfigSchema", () => {
  it("accepts URL-safe capability tokens up to 128 characters", () => {
    expect(WebhookConfigSchema.parse({ endpointToken: "a".repeat(128) })).toEqual({
      endpointToken: "a".repeat(128),
    });
  });

  it.each([{ endpointToken }, { executionScope: "manager" }])(
    "accepts body or reference delivery in %j",
    (scope) => {
      for (const bodyDelivery of ["body", "reference"]) {
        expect(WebhookConfigSchema.parse({ ...scope, bodyDelivery })).toEqual({
          ...scope,
          bodyDelivery,
        });
      }
      expect(() => WebhookConfigSchema.parse({ ...scope, bodyDelivery: "stream" })).toThrow();
    }
  );
});

describe("WebhookBodyRefSchema", () => {
  const sha256 = "a".repeat(64);

  it("accepts the size, lowercase hex SHA-256 and optional content type", () => {
    expect(WebhookBodyRefSchema.parse({ size: 450449, sha256 })).toEqual({ size: 450449, sha256 });
    expect(
      WebhookBodyRefSchema.parse({ size: 1, sha256, contentType: "application/json" })
    ).toEqual({ size: 1, sha256, contentType: "application/json" });
  });

  it.each([
    { size: -1, sha256 },
    { size: 1.5, sha256 },
    { size: 1, sha256: "A".repeat(64) },
    { size: 1, sha256: "a".repeat(63) },
    { size: 1, sha256, body: {} },
  ])("rejects %j", (bodyRef) => {
    expect(() => WebhookBodyRefSchema.parse(bodyRef)).toThrow();
  });
});

describe("TeamChatMessageCreatedHookInputSchema", () => {
  it("keeps the complete Message snapshot", () => {
    const input = {
      eventId: "event-1",
      channelId: "channel-1",
      groupId: "group-1",
      messageId: "message-1",
      occurredAt: "2026-09-09T00:00:00Z",
      snapshot: {
        id: "message-1",
        threadId: "root-message-1",
        personType: "manager",
        personId: "manager-1",
        files: [{ id: "file-1" }],
        reactions: [{ emoji: "thumbsup" }],
      },
    };

    expect(TeamChatMessageCreatedHookInputSchema.parse(input)).toEqual(input);
  });
});

describe("fixed webhook response", () => {
  it.each([{ endpointToken }, { executionScope: "manager" }])(
    "accepts responses in %j",
    (scope) => {
      const response = {
        statusCode: 200,
        contentType: "application/xml; charset=utf-8",
        body: "<result>OK</result>\n",
      };
      expect(WebhookConfigSchema.parse({ ...scope, response })).toEqual({ ...scope, response });
      expect(WebhookConfigSchema.parse(scope)).toEqual(scope);
    }
  );

  it.each([
    { statusCode: 200, contentType: "application/json", body: '{"ok":true}\n' },
    { statusCode: 200, contentType: "text/plain", body: "\uFEFF😀\n" },
    { statusCode: 200, contentType: 'text/plain; charset=utf-8; charset="utf-8"' },
    { statusCode: 204, contentType: "text/plain" },
    { statusCode: 205, contentType: "text/plain", body: "" },
    { statusCode: 299, contentType: 'text/plain; charset="utf-8"', body: "a".repeat(65536) },
    { statusCode: 200, contentType: "text/plain", body: "한".repeat(21845) },
  ])("accepts valid response $statusCode $contentType", (response) => {
    expect(WebhookConfigSchema.safeParse({ endpointToken, response }).success).toBe(true);
  });

  it.each([
    {},
    { statusCode: 200 },
    { contentType: "text/plain" },
    { statusCode: 199, contentType: "text/plain" },
    { statusCode: 300, contentType: "text/plain" },
    { statusCode: 200.5, contentType: "text/plain" },
    { statusCode: 200, contentType: 'text/plain; x="\x00"' },
    { statusCode: 200, contentType: 'text/plain; x="\uD800"' },
    { statusCode: 200, contentType: "text/plain; charset=utf-8; charset=ascii" },
    { statusCode: 200, contentType: "invalid" },
    { statusCode: 200, contentType: "text/plain\r\nX-Test: injected" },
    { statusCode: 200, contentType: "text/plain\n" },
    { statusCode: 200, contentType: "text/plain; charset\r\n=utf-8" },
    { statusCode: 200, contentType: "text/plain; charset" },
    { statusCode: 200, contentType: 'text/plain; charset="unclosed' },
    { statusCode: 200, contentType: "text/plain", body: {} },
    { statusCode: 200, contentType: "text/plain", body: "\uD800" },
    { statusCode: 200, contentType: "text/plain", body: "\uDC00" },
    { statusCode: 200, contentType: "text/plain", body: "a".repeat(65537) },
    { statusCode: 200, contentType: "text/plain", body: "한".repeat(21846) },
    { statusCode: 204, contentType: "text/plain", body: "x" },
    { statusCode: 205, contentType: "text/plain", body: "x" },
  ])("rejects invalid response %#", (response) => {
    expect(WebhookConfigSchema.safeParse({ endpointToken, response }).success).toBe(false);
  });
});

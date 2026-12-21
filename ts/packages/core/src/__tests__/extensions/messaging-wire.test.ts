import { describe, expect, it } from "vitest";
import {
  createMessagingExtension,
  InboxGetMediumMessageErrorReasonInputSchema,
  InboxGetReplyModeInputSchema,
  InboxGetReplyModeOutputSchema,
  InboxGetWritingTypesInputSchema,
  MessagingFunctionNames,
  OnMediumMessageCreatedInputSchema,
  PrebuiltGetCustomEditorWamInputSchema,
  PrebuiltValidateEntityInputSchema,
} from "../../extensions/index.js";
import type { MessagingAppContext, PrebuiltValidateEntityInput } from "../../extensions/index.js";
import type { Context } from "../../types/context.js";

// Payloads below follow the protobuf JSON that Channel sends: default scalar
// values are included, int32 values are numbers, int64 values are strings.
const userChat = {
  id: "user-chat-1",
  channelId: "channel-1",
  userId: "user-1",
  mediumType: "app",
  mediumId: "app-1",
  mediumTopicKey: "topic-1",
};

const message = {
  id: "message-1",
  channelId: "channel-1",
  chatType: "userChat",
  chatId: "user-chat-1",
  personType: "manager",
  personId: "manager-1",
  language: "ko",
  createdAt: "2026-12-16T05:24:15.244Z",
  version: "0",
  errorCode: 0,
};

// Prebuilt Functions receive only the content of a message being written: no chat metadata such
// as id or chatId.
const draftMessage = {
  blocks: [{ type: "text", value: "Spring sale starts today" }],
  buttons: [],
  files: [{ url: "https://cdn.example.com/sale.png", mime: "image/png", fileName: "sale.png" }],
};

const user = {
  id: "user-1",
  channelId: "channel-1",
  type: "USER_TYPE_MEMBER",
  createdAt: "2026-01-02T03:04:05Z",
  version: "12",
};

const contact = (address: string, lastSeenAt?: string) => ({
  id: `contact-${address}`,
  channelId: "channel-1",
  userId: "user-1",
  userType: "member",
  mediumType: "app",
  mediumId: "app-1",
  address,
  ...(lastSeenAt ? { lastSeenAt } : {}),
  createdAt: "2026-01-02T03:04:05Z",
  updatedAt: "2026-12-01T00:00:00Z",
  userVersion: "12",
  version: "3",
});

describe("messaging wire contract", () => {
  it("accepts the numeric errorCode that every message payload carries", () => {
    const parsed = OnMediumMessageCreatedInputSchema.parse({ userChat, message });

    expect(parsed.message.errorCode).toBe(0);
    expect(() =>
      OnMediumMessageCreatedInputSchema.parse({ userChat, message: { ...message, errorCode: "0" } })
    ).toThrow();
  });

  it("requires a numeric errorCode for getMediumMessageErrorReason", () => {
    const parsed = InboxGetMediumMessageErrorReasonInputSchema.parse({
      userChat,
      message: { ...message, errorCode: 91001 },
    });

    expect(parsed.message.errorCode).toBe(91001);
    expect(() =>
      InboxGetMediumMessageErrorReasonInputSchema.parse({
        userChat,
        message: { ...message, errorCode: "91001" },
      })
    ).toThrow();
    const { errorCode: _omitted, ...withoutErrorCode } = message;
    expect(() =>
      InboxGetMediumMessageErrorReasonInputSchema.parse({ userChat, message: withoutErrorCode })
    ).toThrow();
  });

  it("parses the optional user and contacts of getWritingTypes in the order sent", () => {
    const parsed = InboxGetWritingTypesInputSchema.parse({
      userChat,
      user,
      contacts: [
        contact("integration-b-user", "2026-12-16T05:00:00Z"),
        contact("integration-a-user", "2026-12-15T05:00:00Z"),
        contact("integration-c-user"),
      ],
    });

    expect(parsed.user?.id).toBe("user-1");
    expect(parsed.contacts?.map((item) => item.address)).toEqual([
      "integration-b-user",
      "integration-a-user",
      "integration-c-user",
    ]);
    expect(parsed.contacts?.[0]?.version).toBe("3");
    expect(parsed.contacts?.[2]?.lastSeenAt).toBeUndefined();
  });

  it("keeps an absent contacts key distinct from an empty contacts list", () => {
    const notProvided = InboxGetWritingTypesInputSchema.parse({ userChat });
    const none = InboxGetWritingTypesInputSchema.parse({ userChat, contacts: [] });

    expect(notProvided.user).toBeUndefined();
    expect(notProvided.contacts).toBeUndefined();
    expect(none.contacts).toEqual([]);
  });

  it.each([
    ["null", { mediumTopicBuildKey: null }],
    ["absent", {}],
  ])("accepts a %s mediumTopicBuildKey for campaign validation", (_label, key) => {
    const parsed = PrebuiltValidateEntityInputSchema.parse({
      message: draftMessage,
      entityType: "campaign",
      entityId: "campaign-1",
      ...key,
      campaign: { id: "campaign-1", name: "Spring sale" },
      campaignMsg: { id: "campaign-msg-1", campaignId: "campaign-1" },
    });

    expect(parsed.mediumTopicBuildKey).toBeUndefined();
    expect(parsed.campaign).toMatchObject({ id: "campaign-1" });
    expect(parsed.campaignMsg).toMatchObject({ campaignId: "campaign-1" });
    expect(parsed.oneTimeMsg).toBeUndefined();
  });

  it("keeps the workflow mediumTopicBuildKey", () => {
    const parsed = PrebuiltValidateEntityInputSchema.parse({
      message: draftMessage,
      entityType: "workflow",
      entityId: "workflow-1",
      mediumTopicBuildKey: "builder-1",
    });

    expect(parsed.mediumTopicBuildKey).toBe("builder-1");
  });

  it("passes a validateEntity message without chat metadata to the handler", async () => {
    const seen: PrebuiltValidateEntityInput[] = [];
    const extension = createMessagingExtension({
      prebuilt: {
        validateEntity: (_ctx, input) => {
          seen.push(input);
          return { entityType: input.entityType, entityId: input.entityId, reasons: [] };
        },
      },
    });
    const ctx = { caller: { type: "manager" }, channel: { id: "channel-1" } } as Context;

    const result = await extension.groups.prebuilt.validateEntity.handler(ctx, {
      message: draftMessage,
      entityType: "oneTimeMsg",
      entityId: "one-time-msg-1",
    });

    expect(result).toEqual({ entityType: "oneTimeMsg", entityId: "one-time-msg-1", reasons: [] });
    expect(seen[0]?.message.id).toBeUndefined();
    expect(seen[0]?.message.chatId).toBeUndefined();
    expect(seen[0]?.message.blocks).toEqual(draftMessage.blocks);
    expect(seen[0]?.message.files?.[0]?.fileName).toBe("sale.png");
  });

  it("accepts a null mediumTopicBuildKey for the prebuilt custom editor", () => {
    const parsed = PrebuiltGetCustomEditorWamInputSchema.parse({
      entityType: "oneTimeMsg",
      entityId: "one-time-msg-1",
      mediumTopicBuildKey: null,
    });

    expect(parsed.mediumTopicBuildKey).toBeUndefined();
  });

  it("validates the getReplyMode answer", () => {
    expect(InboxGetReplyModeInputSchema.parse({})).toEqual({});
    expect(InboxGetReplyModeOutputSchema.parse({ replyMode: "single" }).replyMode).toBe("single");
    expect(InboxGetReplyModeOutputSchema.parse({ replyMode: "multiple" }).replyMode).toBe(
      "multiple"
    );
    expect(() => InboxGetReplyModeOutputSchema.parse({ replyMode: "SINGLE" })).toThrow();
    expect(() => InboxGetReplyModeOutputSchema.parse({})).toThrow();
  });

  it("registers getReplyMode and calls it without a channel", async () => {
    const seen: MessagingAppContext[] = [];
    const extension = createMessagingExtension({
      inbox: {
        onMediumMessageCreated: () => ({ sendResult: { sendState: "succeeded" } }),
        getReplyMode: (ctx) => {
          seen.push(ctx);
          return { replyMode: "single" };
        },
      },
    });

    expect(MessagingFunctionNames.inbox.getReplyMode).toBe("inbox.getReplyMode");
    expect(Object.keys(extension.groups.inbox)).toEqual(["onMediumMessageCreated", "getReplyMode"]);

    // The generic Function context type requires a channel; this call has none.
    const appScoped = { caller: { type: "system" } } as unknown as Context;
    const result = await extension.groups.inbox.getReplyMode.handler(appScoped, {});
    const withChannel = { caller: { type: "system" }, channel: { id: "channel-1" } } as Context;
    await extension.groups.inbox.getReplyMode.handler(withChannel, {});

    expect(result).toEqual({ replyMode: "single" });
    expect(seen).toHaveLength(2);
    expect(seen.every((ctx) => !("channel" in ctx))).toBe(true);
    expect(seen[1]?.caller.type).toBe("system");
  });
});

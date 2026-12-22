import { describe, it } from "vitest";
import type {
  MessagingAppContext,
  MessagingInboxExtensionInterface,
  MessagingInboxProvider,
} from "../../index.js";

describe("messaging app-level context type", () => {
  it("does not expose a channel to getReplyMode handlers", () => {
    const provider: MessagingInboxProvider = {
      onMediumMessageCreated: () => ({ sendResult: { sendState: "succeeded" } }),
      getReplyMode: (ctx) => {
        // @ts-expect-error getReplyMode is called without a channel.
        void ctx.channel.id;
        return { replyMode: ctx.caller.type === "system" ? "single" : "multiple" };
      },
    };
    const appContext: MessagingAppContext = { caller: { type: "system" }, language: "ko" };
    const withChannel: MessagingAppContext = {
      caller: { type: "system" },
      // @ts-expect-error An app-level context carries no channel.
      channel: { id: "channel-1" },
    };
    const implementation: Pick<MessagingInboxExtensionInterface, "getReplyMode"> = {
      getReplyMode: async () => ({ replyMode: "single" }),
    };
    void [provider, appContext, withChannel, implementation];
  });
});

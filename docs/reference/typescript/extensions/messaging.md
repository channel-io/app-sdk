# Messaging Extension

Use the `messaging` v1 Extension when an app connects an external messaging medium to Channel.
Messaging is an advanced integration: its app-level setup, channel permissions, runtime Functions,
and external-provider delivery must be designed as separate boundaries.

## TypeScript entry points

The SDK provides:

- `@Extension("messaging")` for Extension registration;
- `Messaging.inbox.*()` and `Messaging.prebuilt.*()` method decorators from
  `@channel.io/app-sdk-server`, bundling the correct relative Function name and Zod schemas;
- `MessagingFunctionNames`, DTO schemas, and interfaces from `@channel.io/app-sdk-core`;
- `createMessagingExtension()` for lower-level `ExtensionDefinition` consumers.

The runtime Function prefix is always `extension.messaging.*`. Payload fields use camelCase.

```ts
import {
  Extension,
  Messaging,
  type MessagingInboxExtensionInterface,
  type OnMediumMessageCreatedInput,
  type OnMediumMessageCreatedOutput,
  type Context,
} from "@channel.io/app-sdk-server";

@Extension({ name: "messaging", systemVersion: "v1" })
export class InboxMessagingExtension implements MessagingInboxExtensionInterface {
  @Messaging.inbox.onMediumMessageCreated()
  async onMediumMessageCreated(
    _ctx: Context,
    input: OnMediumMessageCreatedInput,
  ): Promise<OnMediumMessageCreatedOutput> {
    await deliverToProvider(input.userChat, input.message);
    return { sendResult: { sendState: "succeeded" } };
  }
}
```

List the decorated class in the NestJS module's `providers`. `ChannelAppModule` discovers its
Functions and `autoRegister` performs normal Extension registration.

## Function groups

Inbox Functions cover incoming/outgoing medium messages, chat closure, available writing types,
custom-editor WAMs, medium-topic selection, provider error descriptions, and the app's reply
mode. Prebuilt Functions cover writing types, entity validation, custom editors, topic building,
and default options.

Implement only the optional Functions your enabled product flow requires. The inbox
`onMediumMessageCreated` handler is the core delivery Function and is required by
`MessagingInboxExtensionInterface`.

`sendResult.sendState` accepts `"succeeded"`, `"pending"`, or `"failed"`.

For synchronous delivery, wait for the provider to confirm success, then return `"succeeded"`.
Channel updates the message's delivery state, so no separate `patchMessage` call is needed.
For asynchronous delivery, return `"pending"` after accepting the work, then use `patchMessage`
to report the final success or failure once delivery completes. See
[Message delivery updates](../NATIVE.md#message-delivery-updates) for permissions and patch fields.

Keep the callback focused on the delivery result. To store an `errorCode` on a failed message,
use `patchMessage` with the final failure state and code, including both fields in `updateMask`.
Returning `sendResult.errorCode` alone does not store it on the message. The stored code can be
used by `getMediumMessageErrorReason` to return a safe user-facing `errorMessage`.

## Contract details

### Reply mode

`inbox.getReplyMode` tells Channel how many replies Channel can send in a chat that the app
creates. Return `{ replyMode: "single" }` when the medium accepts only one reply per chat
(board-style, such as a review or inquiry board). Return `{ replyMode: "multiple" }` for a
chat-style medium. Channel treats apps that do not implement the Function as `"multiple"`.

The question is about the app, not about one chat or channel. Channel calls it without a
channel, so the handler receives `MessagingAppContext`: `Context` without `channel`, which makes
`ctx.channel.id` a type error. Answer from the app's own configuration, quickly and without side
effects. Channel may cache the answer for a short time. Once the Function is
registered, a failed or invalid answer is reported as an error; Channel does not fall back to
`"multiple"`. Return the lowercase values only.

```ts
@Messaging.inbox.getReplyMode()
async getReplyMode(
  _ctx: MessagingAppContext,
  _input: InboxGetReplyModeInput
): Promise<InboxGetReplyModeOutput> {
  return { replyMode: "single" };
}
```

Decorators do not check parameter types, so declare `ctx` as `MessagingAppContext` yourself.
With `createMessagingExtension`, the `getReplyMode` handler already receives that type.

### Writing types input

Besides `userChat`, the `inbox.getWritingTypes` input can carry two optional keys:

- `user`: the chat's user. For a shared chat, Channel resolves the user in the origin channel.
- `contacts`: the user's contacts on this app's medium in that channel. They are ordered by
  `lastSeenAt` descending, and contacts without `lastSeenAt` come last.

An absent key means Channel did not provide the value, so look it up yourself as before. An
empty `contacts` array means the user has no contact on the app's medium. One app can have
several integrations, and the list can contain contacts from all of them. Filter by the
integration the chat belongs to before choosing a contact; `contacts[0]` is not guaranteed to
belong to it.

### Message error codes

`message.errorCode` is a signed 32-bit JSON number. It comes with chat messages, the `message` of
`inbox.onMediumMessageCreated` and `inbox.getMediumMessageErrorReason`. Each of them carries it,
and the value is `0` when the message has no error. `getMediumMessageErrorReason` receives the
stored code. A message that is still being written has no `errorCode`: this is the `message` of
`inbox.getCustomEditorWam` and of the `prebuilt` Functions.

### Prebuilt message, topic keys, and entity snapshots

The `message` of `prebuilt` Functions is a message that is still being written. Channel sends only
its content: `blocks`, `buttons`, `files`, and `customPayload`. Chat metadata such as `id`,
`chatId`, `chatType`, and `personId` is not sent, so these fields are optional in
`MessagingPrebuiltMessage`. Do not rely on them in `prebuilt.validateEntity`.

`mediumTopicBuildKey` is always set for `workflow` entities. For `campaign` and `oneTimeMsg`
entities it can be absent or `null`, and the SDK turns both into `undefined`. This applies to
`prebuilt.validateEntity` and `prebuilt.getCustomEditorWam`.

`prebuilt.validateEntity` also receives the entity as it will be published, with the draft
already applied. A one-time message comes as `oneTimeMsg`. A campaign comes as `campaign`, and
each call carries one `campaignMsg`. Channel clears draft and statistics fields before sending a
snapshot, but the payload keeps proto default values. Cleared numbers such as `sent`, `view`,
`goal`, and `click` still appear as `0`, and other empty fields can appear as `""`, `[]`, or `{}`.
Do not read a key's presence or a default value as real data. The `oneTimeMsg`, `campaign`, and
`campaignMsg` keys are absent when Channel does not provide that snapshot, so skip the related
checks in that case.

## Registration and permissions

Normal SDK auto-registration publishes the `messaging` Extension and its Function schemas.
Additional messaging product setup is coordinated through AppStore configuration and is not
automated by the SDK helper. Do not assume that registering the Extension grants channel-scoped
Native Function permissions.

Before implementation:

1. choose inbox, prebuilt, or both;
2. identify the Native Functions needed by that flow;
3. request only those app/channel permission scopes;
4. map provider identities to Channel users/chats without exposing provider secrets;
5. define delivery idempotency, retry, ordering, and close/reopen behavior.

Use a channel token and the typed `NativeFunctionClient` proxy for server-side Channel operations.
See [Native Functions](../NATIVE.md) and [authentication and tokens](../AUTH-AND-TOKENS.md).

## Reliability and security

- Deduplicate provider events before side effects.
- Make retries safe and preserve provider event ordering where required.
- Treat external IDs, message content, and contact data as sensitive.
- Keep access tokens and provider credentials server-side.
- Return stable Function error types without echoing message payloads or credentials.
- Validate WAM input and keep privileged writes on the server unless the current manager is the
  intended actor.

For a product-level task flow, start with the localized
[Extension guide](../../../guides/en/extensions/messaging.md). For exact DTO fields, use the
installed package types and schemas.

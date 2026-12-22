---
"@channel.io/app-sdk-core": minor
"@channel.io/app-sdk-server": minor
---

Update the messaging contract to match what Channel sends.

- Add `inbox.getReplyMode` (`Messaging.inbox.getReplyMode()`, `InboxGetReplyMode{Input,Output}Schema`). It returns `"single"` for board-style apps where Channel can reply once per chat, or `"multiple"`. Channel calls it without a channel, so its handler receives the new `MessagingAppContext` (`Context` without `channel`).
- Add optional `user` and `contacts` (`MessagingContactSchema`) to the `inbox.getWritingTypes` input. An absent key means the value was not provided; an empty `contacts` array means the user has no contact on the app's medium.
- Fix `message.errorCode` to be a signed 32-bit number. Inputs to `getMediumMessageErrorReason` used to require a string and were rejected. Chat message inputs such as `onMediumMessageCreated` always carry this field, so Go apps could not decode them before this fix. Prebuilt `message` inputs do not carry it.
- Make the chat metadata of the prebuilt `message` optional (`id`, `chatId`, `chatType`, `language`, `personId`, `channelId`, `createdAt`, `personType`). Channel sends only the content of the message being written (`blocks`, `buttons`, `files`, `customPayload`), so `prebuilt.validateEntity` rejected every real input before this fix.
- Accept an absent or `null` `mediumTopicBuildKey` for `campaign` and `oneTimeMsg` in `prebuilt.validateEntity` and `prebuilt.getCustomEditorWam`, and add the `oneTimeMsg`, `campaign`, and `campaignMsg` snapshots to the `validateEntity` input.

`MessagingMessage.errorCode` and `InboxGetMediumMessageErrorReasonInput.message.errorCode` change from `string` to `number`. `mediumTopicBuildKey` in the two prebuilt inputs and the chat metadata of `MessagingPrebuiltMessage` are now optional.

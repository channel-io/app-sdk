---
"@channel.io/app-sdk-core": minor
---

Add `MESSAGE_OPTION_DO_NOT_TRIGGER_ALF` to message write requests and Messaging Extension events. Set it in `dto.options` when calling `writeUserChatMessageAsUser` to save a message without triggering ALF. If the API does not yet support this option, it may accept the message and still trigger ALF.

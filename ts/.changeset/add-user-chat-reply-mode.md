---
"@channel.io/app-sdk-core": minor
---

Add optional `replyMode` to the `findOrCreateUserChatByMedium` Native Function params, typed as the new `NativeUserChatReplyMode` (`USER_CHAT_REPLY_MODE_UNSPECIFIED`, `USER_CHAT_REPLY_MODE_SINGLE`, `USER_CHAT_REPLY_MODE_MULTIPLE`). It says how many replies Channel can send in the chat: once (`SINGLE`, board-style) or many times (`MULTIPLE`, chat-style). It applies only when the call creates a new user chat; an existing user chat that is reused keeps its reply mode. `desiredAlfTurnMode` and `NativeUserChatDesiredAlfTurnMode` are now deprecated in favor of `replyMode`; the old field is still accepted, so existing calls keep working. Set only one of the two.

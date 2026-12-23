---
"@channel.io/app-sdk-core": minor
---

Add optional `alfSessionId` to `message.alf` in Messaging Extension inputs. It is the ID of the ALF session that wrote the message. Channel omits it for the notices it posts when ALF fails or hits its usage limit. An ID alone does not mean the message is an answer: a handoff message may have one, and some ALF messages, including answers, have no ID.

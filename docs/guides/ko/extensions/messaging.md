# Messaging Extension

Messaging은 외부 medium을 Channel inbox와 prebuilt message 흐름에 연결합니다. Extension Function,
channel 권한, provider webhook, AppStore product 설정의 lifecycle이 서로 다르기 때문에 advanced
integration으로 다룹니다.

## 흐름부터 선택하기

Inbox, prebuilt 또는 둘 다를 선택합니다. 선택한 흐름마다 다음을 정의하세요.

- provider identity와 Channel user/chat mapping
- inbound/outbound message ownership
- 지원할 writing type과 선택적 editor/selector WAM
- 필요한 channel-scoped Native Function 권한
- idempotency key, 순서, 재시도, close/reopen, partial failure 정책

## TypeScript

`@Extension({ name: "messaging", systemVersion: "v1" })`을 선언하고
`Messaging.inbox.*()` 또는 `Messaging.prebuilt.*()` decorator를 사용합니다. 이 decorator는 정확한
relative Function 이름과 schema를 함께 적용합니다. Function group과 DTO는
[TypeScript Messaging 레퍼런스](../../../reference/typescript/extensions/messaging.md)를 확인하세요.

## Go

```go
err := app.Use(messaging.Extension().
  InboxOnMediumMessageCreated(handler.OnMessage).
  InboxGetWritingTypes(handler.GetWritingTypes).
  InboxGetCustomEditorWAM(handler.GetEditor))
```

선택한 흐름에 필요한 builder method만 추가합니다.
[Go Extension 레퍼런스](../../../reference/go/EXTENSIONS.md#builder-packages)도 확인하세요.

## 계약 참고

- `inbox.getReplyMode`는 앱이 만드는 상담에서 Channel이 답을 한 번만 보낼 수 있는지(`"single"`,
  게시판형), 여러 번 보낼 수 있는지(`"multiple"`)를 알려 줍니다. Channel은 이 함수를 channel 없이
  호출합니다. 구현하지 않은 앱은 `"multiple"`로 간주합니다.
- `inbox.getWritingTypes` 입력에는 `user`와 `contacts`가 올 수 있습니다. key가 없으면 제공되지 않은
  것이므로 직접 조회합니다. 빈 `contacts` 배열은 user에게 contact가 없다는 뜻입니다. 한 앱의 여러
  연동 contact가 섞여 올 수 있으므로, 하나를 고르기 전에 상담의 연동으로 거릅니다.
- `onMediumMessageCreated`와 `getMediumMessageErrorReason`이 받는 상담 message의 `message.errorCode`는
  숫자이며, 오류가 없으면 `0`입니다. `prebuilt` Function의 `message`처럼 작성 중인 message에는
  `errorCode`가 없습니다.
- `campaign`과 `oneTimeMsg`에서는 `mediumTopicBuildKey`가 없거나 `null`일 수 있습니다.
  `prebuilt.validateEntity`는 `oneTimeMsg`, `campaign`, `campaignMsg` snapshot도 받습니다.
  snapshot에서 비운 필드도 통계의 `0` 같은 기본값으로 남아 있을 수 있습니다.

자세한 내용은 [contract details](../../../reference/typescript/extensions/messaging.md#contract-details)를
확인하세요.

## 등록과 보안

SDK auto-registration은 `messaging:v1` Extension과 Function schema를 공개합니다. 추가 messaging
product setup은 명시적인 AppStore 설정 단계이며, 일반 Extension 등록이 channel 권한을 자동으로
부여하지는 않습니다.

- Server-side Channel operation에는 channel token을 사용합니다.
- Provider credential과 token은 서버에만 둡니다.
- WAM data를 검증하고 server mutation을 다시 인가합니다.
- Side effect 전에 provider event를 deduplicate합니다.
- Message/contact data를 로그로 남기지 말고 권한 누락, duplicate, provider rejection, retry,
  closed chat, partial delivery를 테스트합니다.

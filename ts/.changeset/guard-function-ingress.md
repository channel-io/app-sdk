---
"@channel.io/app-sdk": patch
"@channel.io/app-sdk-server": patch
---

Support signature verification on the SDK's Function HTTP routes with `skipSignatureVerification: false`. New CLI projects using the bundled SDK version enable this setting and retain raw-body capture. Existing projects can enable it after verifying that their Function callers sign requests.

# @channel.io/app-sdk

## 0.49.0

### Patch Changes

- Updated dependencies [8af1d28]
- Updated dependencies [742af92]
- Updated dependencies [189df82]
- Updated dependencies [de8b619]
- Updated dependencies [3bee9d8]
  - @channel.io/app-sdk-core@0.49.0
  - @channel.io/app-sdk-server@0.49.0
  - @channel.io/app-sdk-wam@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [17e1d57]
  - @channel.io/app-sdk-core@0.48.0
  - @channel.io/app-sdk-server@0.48.0
  - @channel.io/app-sdk-wam@0.48.0

## 0.47.1

### Patch Changes

- d9be0be: Support signature verification on the SDK's Function HTTP routes with `skipSignatureVerification: false`. New CLI projects using the bundled SDK version enable this setting and retain raw-body capture. Before enabling it in an existing project, configure the matching signing key, enable raw-body capture, and verify that Function callers sign requests.
- Updated dependencies [d9be0be]
  - @channel.io/app-sdk-server@0.47.1
  - @channel.io/app-sdk-core@0.47.1
  - @channel.io/app-sdk-wam@0.47.1

## 0.47.0

### Patch Changes

- Updated dependencies [9d69783]
  - @channel.io/app-sdk-server@0.47.0
  - @channel.io/app-sdk-core@0.47.0
  - @channel.io/app-sdk-wam@0.47.0

## 0.46.0

### Minor Changes

- c66d4f0: Use Zod 4.6.7 for runtime validation and its native JSON Schema exporter. Update app-owned Zod dependencies and schema definitions together when upgrading the SDK; Zod 3 schemas are no longer supported.

  Registration exports inline Draft 7 input schemas, including defaults and transforms. Unsupported non-JSON types and recursive schemas now fail registration explicitly. The shared Go registration fixture is regenerated from the same TypeScript schemas.

  Preserve redirect URL validation before URL normalization and the Issue comment body's 16,000 UTF-16 unit limit. New TypeScript starters and bundled examples use Zod 4. See the Zod migration reference for other validation and metadata differences.

### Patch Changes

- Updated dependencies [07614a1]
- Updated dependencies [c66d4f0]
  - @channel.io/app-sdk-core@0.46.0
  - @channel.io/app-sdk-server@0.46.0
  - @channel.io/app-sdk-wam@0.46.0

## 0.45.0

### Patch Changes

- Updated dependencies [7e7012a]
  - @channel.io/app-sdk-core@0.45.0
  - @channel.io/app-sdk-server@0.45.0
  - @channel.io/app-sdk-wam@0.45.0

## 0.44.0

### Patch Changes

- Updated dependencies [57d938f]
  - @channel.io/app-sdk-core@0.44.0
  - @channel.io/app-sdk-server@0.44.0
  - @channel.io/app-sdk-wam@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [6314ed7]
  - @channel.io/app-sdk-core@0.43.1
  - @channel.io/app-sdk-server@0.43.1
  - @channel.io/app-sdk-wam@0.43.1

## 0.43.0

### Patch Changes

- Updated dependencies [301f0d1]
- Updated dependencies [44edabe]
  - @channel.io/app-sdk-core@0.43.0
  - @channel.io/app-sdk-server@0.43.0
  - @channel.io/app-sdk-wam@0.43.0

## 0.42.0

### Patch Changes

- Updated dependencies [73b923f]
  - @channel.io/app-sdk-core@0.42.0
  - @channel.io/app-sdk-server@0.42.0
  - @channel.io/app-sdk-wam@0.42.0

## 0.41.0

### Patch Changes

- Updated dependencies [2997138]
- Updated dependencies [8d667cf]
  - @channel.io/app-sdk-core@0.41.0
  - @channel.io/app-sdk-server@0.41.0
  - @channel.io/app-sdk-wam@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [b241385]
  - @channel.io/app-sdk-core@0.40.0
  - @channel.io/app-sdk-server@0.40.0
  - @channel.io/app-sdk-wam@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [13f39fa]
  - @channel.io/app-sdk-core@0.39.0
  - @channel.io/app-sdk-server@0.39.0
  - @channel.io/app-sdk-wam@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [07dd59f]
- Updated dependencies [e37d4e8]
  - @channel.io/app-sdk-core@0.38.0
  - @channel.io/app-sdk-server@0.38.0
  - @channel.io/app-sdk-wam@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [f12175f]
  - @channel.io/app-sdk-core@0.37.0
  - @channel.io/app-sdk-server@0.37.0
  - @channel.io/app-sdk-wam@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [9dfedc7]
  - @channel.io/app-sdk-core@0.36.0
  - @channel.io/app-sdk-server@0.36.0
  - @channel.io/app-sdk-wam@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [db0cdd9]
  - @channel.io/app-sdk-core@0.35.0
  - @channel.io/app-sdk-server@0.35.0
  - @channel.io/app-sdk-wam@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [a952c8e]
  - @channel.io/app-sdk-core@0.34.0
  - @channel.io/app-sdk-server@0.34.0
  - @channel.io/app-sdk-wam@0.34.0

## 0.33.1

### Patch Changes

- Updated dependencies [a6ac801]
  - @channel.io/app-sdk-server@0.33.1
  - @channel.io/app-sdk-core@0.33.1
  - @channel.io/app-sdk-wam@0.33.1

## 0.33.0

### Patch Changes

- Updated dependencies [e6bd116]
  - @channel.io/app-sdk-core@0.33.0
  - @channel.io/app-sdk-server@0.33.0
  - @channel.io/app-sdk-wam@0.33.0

## 0.32.0

### Patch Changes

- Updated dependencies [78ec26e]
- Updated dependencies [ebaa4d5]
  - @channel.io/app-sdk-core@0.32.0
  - @channel.io/app-sdk-server@0.32.0
  - @channel.io/app-sdk-wam@0.32.0

## 0.31.1

### Patch Changes

- Updated dependencies [9f1cb0d]
  - @channel.io/app-sdk-core@0.31.1
  - @channel.io/app-sdk-server@0.31.1
  - @channel.io/app-sdk-wam@0.31.1

## 0.31.0

### Patch Changes

- Updated dependencies [e47036b]
  - @channel.io/app-sdk-core@0.31.0
  - @channel.io/app-sdk-server@0.31.0
  - @channel.io/app-sdk-wam@0.31.0

## 0.30.0

### Minor Changes

- 2fd7500: Align Issue v1 batch item errors with the common invalidInput contract. Replace the legacy invalidArgument/validationFailed item types. Coordinate rollout with the App Store definition migration and provider apps.

### Patch Changes

- Updated dependencies [2fd7500]
  - @channel.io/app-sdk-core@0.30.0
  - @channel.io/app-sdk-server@0.30.0
  - @channel.io/app-sdk-wam@0.30.0

## 0.29.0

### Patch Changes

- Updated dependencies [130c4ff]
  - @channel.io/app-sdk-core@0.29.0
  - @channel.io/app-sdk-server@0.29.0
  - @channel.io/app-sdk-wam@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [97691ac]
  - @channel.io/app-sdk-core@0.28.0
  - @channel.io/app-sdk-server@0.28.0
  - @channel.io/app-sdk-wam@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [28a8979]
  - @channel.io/app-sdk-core@0.27.0
  - @channel.io/app-sdk-server@0.27.0
  - @channel.io/app-sdk-wam@0.27.0

## 0.26.0

### Patch Changes

- Updated dependencies [91c7950]
- Updated dependencies [c7467db]
- Updated dependencies [ea88a07]
- Updated dependencies [8e738f3]
  - @channel.io/app-sdk-core@0.26.0
  - @channel.io/app-sdk-wam@0.26.0
  - @channel.io/app-sdk-server@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [6798f5f]
- Updated dependencies [8a8cb45]
- Updated dependencies [4c100f1]
- Updated dependencies [ecfde4e]
- Updated dependencies [9ddc724]
  - @channel.io/app-sdk-core@0.25.0
  - @channel.io/app-sdk-server@0.25.0
  - @channel.io/app-sdk-wam@0.25.0

## 0.24.2

### Patch Changes

- Updated dependencies [63d3174]
  - @channel.io/app-sdk-core@0.24.2
  - @channel.io/app-sdk-server@0.24.2
  - @channel.io/app-sdk-wam@0.24.2

## 0.24.1

### Patch Changes

- Updated dependencies [a5e4958]
  - @channel.io/app-sdk-core@0.24.1
  - @channel.io/app-sdk-server@0.24.1
  - @channel.io/app-sdk-wam@0.24.1

## 0.24.0

### Patch Changes

- Updated dependencies [494c902]
- Updated dependencies [836c817]
- Updated dependencies [3e4e4b1]
- Updated dependencies [65d4196]
- Updated dependencies [0ff5a85]
- Updated dependencies [2862b3d]
- Updated dependencies [8354525]
  - @channel.io/app-sdk-core@0.24.0
  - @channel.io/app-sdk-server@0.24.0
  - @channel.io/app-sdk-wam@0.24.0

## 0.23.1

### Patch Changes

- Updated dependencies [186ad95]
  - @channel.io/app-sdk-core@0.23.1
  - @channel.io/app-sdk-server@0.23.1
  - @channel.io/app-sdk-wam@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [49eb8be]
- Updated dependencies [f6141fc]
- Updated dependencies [3db1aac]
- Updated dependencies [2e304e0]
  - @channel.io/app-sdk-core@0.23.0
  - @channel.io/app-sdk-server@0.23.0
  - @channel.io/app-sdk-wam@0.23.0

## 0.22.0

### Patch Changes

- Updated dependencies [cd0e937]
- Updated dependencies [4b31e78]
- Updated dependencies [2794296]
  - @channel.io/app-sdk-core@0.22.0
  - @channel.io/app-sdk-server@0.22.0
  - @channel.io/app-sdk-wam@0.22.0

## 0.21.1

### Patch Changes

- Updated dependencies [cc224b5]
  - @channel.io/app-sdk-core@0.21.1
  - @channel.io/app-sdk-server@0.21.1
  - @channel.io/app-sdk-wam@0.21.1

## 0.21.0

### Patch Changes

- Updated dependencies [d7c35d4]
- Updated dependencies [48e466b]
- Updated dependencies [fb018c8]
- Updated dependencies [aac3364]
  - @channel.io/app-sdk-server@0.21.0
  - @channel.io/app-sdk-core@0.21.0
  - @channel.io/app-sdk-wam@0.21.0

## 0.20.1

### Patch Changes

- Updated dependencies [7632db8]
- Updated dependencies [2ca28c1]
  - @channel.io/app-sdk-core@0.20.1
  - @channel.io/app-sdk-server@0.20.1
  - @channel.io/app-sdk-wam@0.20.1

## 0.20.0

### Patch Changes

- Updated dependencies [5aeeb15]
  - @channel.io/app-sdk-server@0.20.0
  - @channel.io/app-sdk-core@0.20.0
  - @channel.io/app-sdk-wam@0.20.0

## 0.19.1

### Patch Changes

- Updated dependencies [2a83a7e]
- Updated dependencies [956cc26]
  - @channel.io/app-sdk-server@0.19.1
  - @channel.io/app-sdk-core@0.19.1
  - @channel.io/app-sdk-wam@0.19.1

## 0.19.0

### Patch Changes

- Updated dependencies [b3b2ed3]
- Updated dependencies [56e6092]
  - @channel.io/app-sdk-core@0.19.0
  - @channel.io/app-sdk-wam@0.19.0
  - @channel.io/app-sdk-server@0.19.0

## 0.18.2

### Patch Changes

- Updated dependencies [f00ae2b]
  - @channel.io/app-sdk-core@0.18.2
  - @channel.io/app-sdk-server@0.18.2
  - @channel.io/app-sdk-wam@0.18.2

## 0.18.1

### Patch Changes

- Updated dependencies [6f0574d]
  - @channel.io/app-sdk-core@0.18.1
  - @channel.io/app-sdk-server@0.18.1
  - @channel.io/app-sdk-wam@0.18.1

## 0.18.0

### Patch Changes

- 6dfd90d: Generate a current secure TypeScript starter, add first-class Messaging helpers, and verify WAM UI
  against Bezier React 4.0.0-next.14.
- Updated dependencies [6dfd90d]
- Updated dependencies [3cd63f2]
  - @channel.io/app-sdk-core@0.18.0
  - @channel.io/app-sdk-server@0.18.0
  - @channel.io/app-sdk-wam-ui@0.4.1
  - @channel.io/app-sdk-wam@0.18.0

## 0.17.2

### Patch Changes

- Updated dependencies [969c5bd]
  - @channel.io/app-sdk-server@0.17.2
  - @channel.io/app-sdk-core@0.17.2
  - @channel.io/app-sdk-wam@0.17.2

## 0.17.1

### Patch Changes

- Updated dependencies [68fd2df]
  - @channel.io/app-sdk-server@0.17.1
  - @channel.io/app-sdk-core@0.17.1
  - @channel.io/app-sdk-wam@0.17.1

## 0.17.2

### Minor Changes

- f5ca25f: Add typed Hook Extension metadata for app-level public webhook ingress.

### Patch Changes

- Updated dependencies [f5ca25f]
  - @channel.io/app-sdk-core@0.17.2
  - @channel.io/app-sdk-server@0.17.2
  - @channel.io/app-sdk-wam@0.17.2

## 0.16.5

### Patch Changes

- Updated dependencies [5e26385]
  - @channel.io/app-sdk-core@0.16.5
  - @channel.io/app-sdk-server@0.16.5
  - @channel.io/app-sdk-wam@0.16.5

## 0.16.4

### Patch Changes

- Updated dependencies [180d31e]
- Updated dependencies [eb004ca]
  - @channel.io/app-sdk-core@0.16.4
  - @channel.io/app-sdk-server@0.16.4
  - @channel.io/app-sdk-wam@0.16.4

## 0.16.3

### Patch Changes

- Updated dependencies [2b756e6]
  - @channel.io/app-sdk-core@0.16.3
  - @channel.io/app-sdk-server@0.16.3
  - @channel.io/app-sdk-wam@0.16.3

## 0.16.2

### Patch Changes

- Updated dependencies [1fe68d4]
- Updated dependencies [a863969]
  - @channel.io/app-sdk-core@0.16.2
  - @channel.io/app-sdk-server@0.16.2
  - @channel.io/app-sdk-wam@0.16.2

## 0.16.1

### Patch Changes

- Updated dependencies [43c132f]
  - @channel.io/app-sdk-core@0.16.1
  - @channel.io/app-sdk-server@0.16.1
  - @channel.io/app-sdk-wam@0.16.1

## 0.16.0

### Minor Changes

- 825e4bd: Replace the Store extension's runtime-oriented `profile` response with the persisted App Store metadata contract. `getStoreProfile` now returns `relatedAppIds` and localized `i18nMap` content (`images`, `intro`, and `faqs`) directly.

### Patch Changes

- Updated dependencies [825e4bd]
  - @channel.io/app-sdk-core@0.16.0
  - @channel.io/app-sdk-server@0.16.0
  - @channel.io/app-sdk-wam@0.16.0

## 0.15.8

### Patch Changes

- 18aaa89: Add notebook extension contracts and native app notebook helpers.
- Updated dependencies [18aaa89]
  - @channel.io/app-sdk-core@0.15.8
  - @channel.io/app-sdk-server@0.15.8
  - @channel.io/app-sdk-wam@0.15.8

## 0.15.7

### Patch Changes

- Updated dependencies [c5c6735]
  - @channel.io/app-sdk-server@0.15.7
  - @channel.io/app-sdk-core@0.15.7
  - @channel.io/app-sdk-wam@0.15.7

## 0.15.6

### Patch Changes

- Updated dependencies [e894a35]
- Updated dependencies [3b2f92d]
  - @channel.io/app-sdk-core@0.15.6
  - @channel.io/app-sdk-server@0.15.6
  - @channel.io/app-sdk-wam@0.15.6

## 0.15.5

### Patch Changes

- Updated dependencies [d69aabf]
  - @channel.io/app-sdk-core@0.15.5
  - @channel.io/app-sdk-server@0.15.5
  - @channel.io/app-sdk-wam@0.15.5

## 0.15.4

### Patch Changes

- Updated dependencies [4d45a8d]
  - @channel.io/app-sdk-server@0.15.4
  - @channel.io/app-sdk-core@0.15.4
  - @channel.io/app-sdk-wam@0.15.4

## 0.15.3

### Patch Changes

- Updated dependencies [5add83e]
  - @channel.io/app-sdk-core@0.15.3
  - @channel.io/app-sdk-server@0.15.3
  - @channel.io/app-sdk-wam@0.15.3

## 0.15.2

### Patch Changes

- Updated dependencies [c417252]
  - @channel.io/app-sdk-server@0.15.2
  - @channel.io/app-sdk-core@0.15.2
  - @channel.io/app-sdk-wam@0.15.2

## 0.15.1

### Patch Changes

- Updated dependencies [95bd9a3]
- Updated dependencies [a8086c0]
  - @channel.io/app-sdk-server@0.15.1
  - @channel.io/app-sdk-core@0.15.1
  - @channel.io/app-sdk-wam@0.15.1

## 0.15.0

### Patch Changes

- Updated dependencies [b5c8423]
  - @channel.io/app-sdk-server@0.15.0
  - @channel.io/app-sdk-core@0.15.0
  - @channel.io/app-sdk-wam@0.15.0

## 0.14.0

### Patch Changes

- Updated dependencies [77e681f]
  - @channel.io/app-sdk-core@0.14.0
  - @channel.io/app-sdk-server@0.14.0
  - @channel.io/app-sdk-wam@0.14.0

## 0.13.1

### Patch Changes

- e032812: Add polling extension schemas, interfaces, decorator support, documentation, and CLI scaffold with required target channel resolver support.
- Updated dependencies [e032812]
  - @channel.io/app-sdk-core@0.13.1
  - @channel.io/app-sdk-server@0.13.1
  - @channel.io/app-sdk-wam@0.13.1

## 0.13.0

### Patch Changes

- Updated dependencies [3c0a968]
  - @channel.io/app-sdk-core@0.13.0
  - @channel.io/app-sdk-server@0.13.0
  - @channel.io/app-sdk-wam@0.13.0

## 0.12.1

### Patch Changes

- Updated dependencies [79a68d9]
  - @channel.io/app-sdk-core@0.12.1
  - @channel.io/app-sdk-server@0.12.1
  - @channel.io/app-sdk-wam@0.12.1

## 0.12.0

### Patch Changes

- Updated dependencies [f343d9a]
  - @channel.io/app-sdk-core@0.12.0
  - @channel.io/app-sdk-server@0.12.0
  - @channel.io/app-sdk-wam@0.12.0

## 0.11.1

### Patch Changes

- Updated dependencies [639d45e]
  - @channel.io/app-sdk-core@0.11.1
  - @channel.io/app-sdk-server@0.11.1
  - @channel.io/app-sdk-wam@0.11.1

## 0.11.0

### Minor Changes

- f60c575: Add Store extension authoring schemas, helper API, decorator name support, and documentation for self-serve AppStore profile content.

### Patch Changes

- Updated dependencies [f60c575]
- Updated dependencies [60883af]
  - @channel.io/app-sdk-core@0.11.0
  - @channel.io/app-sdk-server@0.11.0
  - @channel.io/app-sdk-wam@0.11.0

## 0.10.0

### Patch Changes

- Updated dependencies [711c51a]
  - @channel.io/app-sdk-core@0.10.0
  - @channel.io/app-sdk-server@0.10.0
  - @channel.io/app-sdk-wam@0.10.0

## 0.9.1

### Patch Changes

- Updated dependencies [7496ae4]
  - @channel.io/app-sdk-core@0.9.1
  - @channel.io/app-sdk-server@0.9.1
  - @channel.io/app-sdk-wam@0.9.1

## 0.9.0

### Patch Changes

- Updated dependencies [8e0736f]
- Updated dependencies [0ef1e25]
  - @channel.io/app-sdk-core@0.9.0
  - @channel.io/app-sdk-server@0.9.0
  - @channel.io/app-sdk-wam@0.9.0

## 0.8.0

### Patch Changes

- Updated dependencies [fb345ff]
  - @channel.io/app-sdk-core@0.8.0
  - @channel.io/app-sdk-server@0.8.0
  - @channel.io/app-sdk-wam@0.8.0

## 0.7.3

### Patch Changes

- Updated dependencies [cb27802]
  - @channel.io/app-sdk-core@0.7.3
  - @channel.io/app-sdk-server@0.7.3
  - @channel.io/app-sdk-wam@0.7.3

## 0.7.2

### Patch Changes

- 46f0eca: Add transient and media storage class support to config extension schemas for draft-only and media-backed setup inputs.
- Updated dependencies [46f0eca]
  - @channel.io/app-sdk-core@0.7.2
  - @channel.io/app-sdk-server@0.7.2
  - @channel.io/app-sdk-wam@0.7.2

## 0.7.1

### Patch Changes

- 6f80f9b: Add WMS supported commerce metadata function contracts.
- Updated dependencies [6f80f9b]
  - @channel.io/app-sdk-core@0.7.1
  - @channel.io/app-sdk-server@0.7.1
  - @channel.io/app-sdk-wam@0.7.1

## 0.7.0

### Minor Changes

- 63114c2: Add the first-class `config` extension surface, including schema exports, interfaces, decorator support, and `context.config` for runtime handlers and tests.

  Align the config schema with AppStore's setup WAM contract and mark the legacy API key extension as deprecated for new setup surfaces.

### Patch Changes

- Updated dependencies [63114c2]
  - @channel.io/app-sdk-core@0.7.0
  - @channel.io/app-sdk-server@0.7.0
  - @channel.io/app-sdk-wam@0.7.0

## 0.6.12

### Patch Changes

- Updated dependencies [58b6f4d]
  - @channel.io/app-sdk-core@0.6.12
  - @channel.io/app-sdk-server@0.6.12
  - @channel.io/app-sdk-wam@0.6.12

## 0.6.11

### Patch Changes

- Updated dependencies [a4bb85f]
  - @channel.io/app-sdk-core@0.6.11
  - @channel.io/app-sdk-server@0.6.11
  - @channel.io/app-sdk-wam@0.6.11

## 0.6.10

### Patch Changes

- Updated dependencies [3f72725]
  - @channel.io/app-sdk-core@0.6.10
  - @channel.io/app-sdk-server@0.6.10
  - @channel.io/app-sdk-wam@0.6.10

## 0.6.9

### Patch Changes

- Updated dependencies [d0ca565]
  - @channel.io/app-sdk-server@0.6.9
  - @channel.io/app-sdk-core@0.6.9
  - @channel.io/app-sdk-wam@0.6.9

## 0.6.8

### Patch Changes

- Updated dependencies [4abf7b5]
  - @channel.io/app-sdk-core@0.6.8
  - @channel.io/app-sdk-server@0.6.8
  - @channel.io/app-sdk-wam@0.6.8

## 0.6.7

### Patch Changes

- Updated dependencies [c0fe9be]
  - @channel.io/app-sdk-core@0.6.7
  - @channel.io/app-sdk-server@0.6.7
  - @channel.io/app-sdk-wam@0.6.7

## 0.6.6

### Patch Changes

- Updated dependencies [6220b54]
  - @channel.io/app-sdk-core@0.6.6
  - @channel.io/app-sdk-server@0.6.6
  - @channel.io/app-sdk-wam@0.6.6

## 0.6.5

### Patch Changes

- Updated dependencies [8f520b2]
  - @channel.io/app-sdk-core@0.6.5
  - @channel.io/app-sdk-server@0.6.5
  - @channel.io/app-sdk-wam@0.6.5

## 0.6.4

### Patch Changes

- 52940de: Add first-class hook extension metadata support with `@Extension({ name: "hook" })`,
  `GetHooksOutputSchema`, `HookExtensionInterface`, and CLI/docs updates for the
  flat AppStore hook registration spec.
- Updated dependencies [52940de]
  - @channel.io/app-sdk-core@0.6.4
  - @channel.io/app-sdk-server@0.6.4
  - @channel.io/app-sdk-wam@0.6.4

## 0.6.3

### Patch Changes

- Updated dependencies [9c3deb7]
  - @channel.io/app-sdk-server@0.6.3
  - @channel.io/app-sdk-core@0.6.3
  - @channel.io/app-sdk-wam@0.6.3

## 0.6.2

### Patch Changes

- Updated dependencies [0c8ad81]
  - @channel.io/app-sdk-server@0.6.2
  - @channel.io/app-sdk-core@0.6.2
  - @channel.io/app-sdk-wam@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies [b1919ce]
  - @channel.io/app-sdk-server@0.6.1
  - @channel.io/app-sdk-core@0.6.1
  - @channel.io/app-sdk-wam@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [e707ff7]
  - @channel.io/app-sdk-core@0.6.0
  - @channel.io/app-sdk-server@0.6.0
  - @channel.io/app-sdk-wam@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [aa9a650]
  - @channel.io/app-sdk-core@0.5.0
  - @channel.io/app-sdk-server@0.5.0
  - @channel.io/app-sdk-wam@0.5.0

## 0.4.2

### Patch Changes

- Updated dependencies [cdc5ff3]
  - @channel.io/app-sdk-core@0.4.2
  - @channel.io/app-sdk-server@0.4.2
  - @channel.io/app-sdk-wam@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies [1c404bb]
  - @channel.io/app-sdk-core@0.4.1
  - @channel.io/app-sdk-server@0.4.1
  - @channel.io/app-sdk-wam@0.4.1

## 0.4.0

### Minor Changes

- 1053ead: Unify context types and improve server infrastructure
  - Remove `ExtensionContext` and `FunctionContext`; unify into single `Context` type aligned with Go `ChannelContext`
  - Add `apiCredentials` to `Context`
  - Change `ValidateCredentialsInput` from wrapped object to flat record; remove `ValidateCredentialsInputSchema`
  - Update `ApiKey` extension schema and CLI `add` command
  - Improve `NativeFunctionClient` design and add token caching to `ChannelAppService`
  - Fix extension registration timing based on `HttpAdapterHost`

### Patch Changes

- Updated dependencies [1053ead]
  - @channel.io/app-sdk-core@0.4.0
  - @channel.io/app-sdk-server@0.4.0
  - @channel.io/app-sdk-wam@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [b8a33ba]
  - @channel.io/app-sdk-server@0.3.1
  - @channel.io/app-sdk-core@0.3.1
  - @channel.io/app-sdk-wam@0.3.1

## 0.3.0

### Minor Changes

- ### Bug Fixes
  - **SignatureGuard**: Fix raw body handling for HMAC signature verification

  ### Features
  - **TokenManager**: TTL-based token caching with auto-refresh, thundering herd prevention, app/channel/manager/user token support
  - **MessageBuilder**: Chaining API for message composition with typed blocks, buttons, files, and mention() helper
  - **Native Function Types**: Typed wrappers for registerExtension, registerCommands, registerAlfTasks, getAlfTaskVersions
  - **ProxyAPI Types**: Typed wrappers for writeGroupMessage, getManager, searchManagers, getUser, and 11 more Channel API functions
  - **Core Extension**: Auto-register "core" extension for apps without @Extension decorators
  - **CJS Compatibility**: Add "default" export condition for CommonJS consumers

### Patch Changes

- cfb8641: Add "default" condition to package exports for CJS compatibility

  Generated NestJS apps compile to CommonJS (`"module": "commonjs"`), but the SDK
  only had `"import"` condition in exports, causing `ERR_PACKAGE_PATH_NOT_EXPORTED`
  at runtime. Adding `"default"` as a fallback condition resolves this.

- Updated dependencies [cfb8641]
- Updated dependencies
  - @channel.io/app-sdk-core@0.3.0
  - @channel.io/app-sdk-server@0.3.0
  - @channel.io/app-sdk-wam@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [8c75548]
  - @channel.io/app-sdk-server@0.2.0
  - @channel.io/app-sdk-core@0.2.0
  - @channel.io/app-sdk-wam@0.2.0

## 0.1.1

### Patch Changes

- 9e5680f: Add "default" condition to package exports for CJS compatibility

  Generated NestJS apps compile to CommonJS (`"module": "commonjs"`), but the SDK
  only had `"import"` condition in exports, causing `ERR_PACKAGE_PATH_NOT_EXPORTED`
  at runtime. Adding `"default"` as a fallback condition resolves this.

- Updated dependencies [9e5680f]
  - @channel.io/app-sdk-core@0.1.1
  - @channel.io/app-sdk-server@0.1.1
  - @channel.io/app-sdk-wam@0.1.1

## 0.1.0

### Minor Changes

- Initial release of Channel.io App SDK packages

### Patch Changes

- Updated dependencies
  - @channel.io/app-sdk-core@0.1.0
  - @channel.io/app-sdk-server@0.1.0
  - @channel.io/app-sdk-wam@0.1.0

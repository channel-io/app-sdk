import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { DiscoveryModule, DiscoveryService, Reflector, type HttpAdapterHost } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import {
  FunctionCallNotFoundError,
  getExtensionFunctionSchemas,
  IssueSearchIssuesInputSchema,
  IssueUpdateIssueInputSchema,
  ProtoFunctionSchemas,
} from "@channel.io/app-sdk-core";
import { ChannelAppService } from "./channel-app.service.js";
import type { ChannelAppModuleOptions } from "./types.js";
import { ExtensionDiscoveryService } from "../discovery/extension-discovery.service.js";
import { Extension, Func, InputSchema, TestFunc } from "../decorators/index.js";
import { ChannelApp, ChannelAppSimpleService } from "../simple/channel-app.js";
import type { ExtensionMetadata } from "../discovery/metadata.interface.js";

// Mock NativeFunctionClient
vi.mock("../native/client.js", () => {
  return {
    NativeFunctionClient: vi.fn().mockImplementation(function () {
      return {
        issueToken: vi.fn().mockResolvedValue({
          accessToken: "mock-access-token",
          refreshToken: "mock-refresh-token",
          expiresIn: 3600,
        }),
        refreshToken: vi.fn().mockResolvedValue({
          accessToken: "mock-refreshed-token",
          refreshToken: "mock-new-refresh-token",
          expiresIn: 3600,
        }),
        registerExtension: vi.fn().mockResolvedValue({ success: true }),
      };
    }),
    NativeFunctionError: class NativeFunctionError extends Error {},
  };
});

import { NativeFunctionClient } from "../native/client.js";
import { TokenManager } from "../token/manager.js";

let originalFetch: typeof globalThis.fetch;

function createNativeTokenFetch() {
  return vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const request = JSON.parse((init?.body as string | undefined) ?? "{}") as {
      method?: string;
    };
    const result =
      request.method === "refreshToken"
        ? {
            accessToken: "mock-refreshed-token",
            refreshToken: "mock-new-refresh-token",
            expiresIn: 3600,
          }
        : {
            accessToken: "mock-access-token",
            refreshToken: "mock-refresh-token",
            expiresIn: 3600,
          };

    return {
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => ({ result }),
      text: async () => JSON.stringify({ result }),
    } as unknown as Response;
  });
}

function createNativeTokenError(message: string): Response {
  return {
    ok: true,
    status: 200,
    statusText: "OK",
    json: async () => ({ error: { code: 401, message } }),
    text: async () => JSON.stringify({ error: { code: 401, message } }),
  } as unknown as Response;
}

function getTokenFetchRequest(index: number): { method: string; params: Record<string, unknown> } {
  const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[index]!;
  return JSON.parse((call[1] as RequestInit).body as string) as {
    method: string;
    params: Record<string, unknown>;
  };
}

function createMockHttpAdapterHost(): HttpAdapterHost {
  const mockServer = { once: vi.fn() };
  return {
    httpAdapter: { getHttpServer: () => mockServer },
  } as unknown as HttpAdapterHost;
}

function createMockDiscoveryService(
  extensions: ExtensionMetadata[] = []
): ExtensionDiscoveryService {
  return {
    hasExtensions: () => extensions.length > 0,
    getExtensions: () => extensions,
    getExtension: (name: string) => extensions.find((e) => e.name === name),
    getFunction: () => undefined,
    getAllFunctions: () => [],
    getPublicFunctions: () => [],
    getTestFunctions: () => [],
  } as unknown as ExtensionDiscoveryService;
}

function createService(
  options: ChannelAppModuleOptions,
  discoveryService?: ExtensionDiscoveryService
): ChannelAppService {
  // Use Object.create to bypass NestJS DI decorators (@Inject, @Optional)
  const service = Object.create(ChannelAppService.prototype) as ChannelAppService;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = service as any;
  s.options = options;
  s.discoveryService = discoveryService;
  s.httpAdapterHost = createMockHttpAdapterHost();
  const nativeClient = new NativeFunctionClient({
    appStoreUrl: options.appStoreUrl,
    debug: options.debug,
  });
  s.nativeClient = nativeClient;
  s.tokenManager = new TokenManager({
    appId: options.appId,
    appSecret: options.appSecret,
    ...(options.appStoreUrl ? { appStoreUrl: options.appStoreUrl } : {}),
    ...(options.tokenCacheStorage ? { cacheStorage: options.tokenCacheStorage } : {}),
    ...(options.tokenRefreshBufferMs !== undefined
      ? { refreshBufferMs: options.tokenRefreshBufferMs }
      : {}),
    ...(options.debug !== undefined ? { debug: options.debug } : {}),
  });
  s.logger = {
    log: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  };
  return service;
}

/** Get the nativeClient mock instance from a service */
function getClient(service: ChannelAppService) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (service as any).nativeClient as {
    registerExtension: ReturnType<typeof vi.fn>;
  };
}

function expireCachedAppToken(service: ChannelAppService): void {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tokenManager = (service as any).tokenManager as TokenManager;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cache = (tokenManager as any).cache.cache as Map<
    string,
    { token: { expiresAt: number }; expiresAt: number }
  >;
  const cached = cache.get("test-app:app");
  if (!cached) {
    throw new Error("Expected app token to be cached");
  }
  cached.token.expiresAt = Date.now() + 60 * 1000;
  cached.expiresAt = Date.now() + 60 * 1000;
}

/**
 * Simulate the HTTP server 'listening' event.
 * onApplicationBootstrap registers a once('listening') handler — this fires it.
 */
async function fireListeningEvent(service: ChannelAppService): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mockServer = (service as any).httpAdapterHost.httpAdapter.getHttpServer();
  const call = (mockServer.once.mock.calls as [string, () => void][]).find(
    ([event]) => event === "listening"
  );
  if (call) await call[1]();
}

describe("ChannelAppService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    originalFetch = globalThis.fetch;
    globalThis.fetch = createNativeTokenFetch();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  // ============================================
  // Auto-registration (via lifecycle hooks)
  // ============================================

  describe("core extension auto-registration", () => {
    it("should register 'core' extension after listening when autoRegister is true", async () => {
      const onAutoRegister = vi.fn();
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
        onAutoRegister,
      };

      const service = createService(options, createMockDiscoveryService([]));
      const client = getClient(service);

      service.onApplicationBootstrap();
      // Nothing registered yet — server not listening
      expect(globalThis.fetch).not.toHaveBeenCalled();

      await fireListeningEvent(service);

      expect(getTokenFetchRequest(0)).toEqual({
        method: "issueToken",
        params: { secret: "test-secret" },
      });
      expect(client.registerExtension).toHaveBeenCalledWith(
        "test-app",
        "core",
        "v1",
        "mock-access-token"
      );
      expect(onAutoRegister).toHaveBeenCalledWith([
        { extensionName: "core", systemVersion: "v1", success: true },
      ]);
    });

    it("should register 'core' when discoveryService is undefined and autoRegister is true", async () => {
      const onAutoRegister = vi.fn();
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
        onAutoRegister,
      };

      const service = createService(options, undefined);
      const client = getClient(service);

      service.onApplicationBootstrap();
      await fireListeningEvent(service);

      expect(client.registerExtension).toHaveBeenCalledWith(
        "test-app",
        "core",
        "v1",
        "mock-access-token"
      );
      expect(onAutoRegister).toHaveBeenCalledWith([
        { extensionName: "core", systemVersion: "v1", success: true },
      ]);
    });

    it("should register discovered extensions instead of 'core' when extensions exist", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
      };

      const extensions: ExtensionMetadata[] = [
        { name: "calendar", systemVersion: "v1", exclusive: false, instance: {}, functions: [] },
      ];
      const service = createService(options, createMockDiscoveryService(extensions));
      const client = getClient(service);

      service.onApplicationBootstrap();
      await fireListeningEvent(service);

      expect(client.registerExtension).toHaveBeenCalledWith(
        "test-app",
        "calendar",
        "v1",
        "mock-access-token"
      );
      expect(client.registerExtension).not.toHaveBeenCalledWith(
        "test-app",
        "core",
        "v1",
        expect.anything()
      );
    });

    it("should not register anything when autoRegister is false", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: false,
      };

      const service = createService(options, createMockDiscoveryService([]));

      service.onApplicationBootstrap();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mockServer = (service as any).httpAdapterHost.httpAdapter.getHttpServer();

      expect(mockServer.once).not.toHaveBeenCalled();
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it("should handle registration failure gracefully", async () => {
      const onAutoRegister = vi.fn();
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
        autoRegisterMaxAttempts: 1,
        onAutoRegister,
      };

      const service = createService(options, createMockDiscoveryService([]));
      const client = getClient(service);
      vi.mocked(client.registerExtension).mockResolvedValueOnce({
        success: false,
        errorMessage: "Registration denied",
      });

      service.onApplicationBootstrap();
      await fireListeningEvent(service);

      expect(onAutoRegister).toHaveBeenCalledWith([
        {
          extensionName: "core",
          systemVersion: "v1",
          success: false,
          error: "Registration denied",
        },
      ]);
    });

    it("should handle registration exception gracefully", async () => {
      const onAutoRegister = vi.fn();
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
        autoRegisterMaxAttempts: 1,
        onAutoRegister,
      };

      const service = createService(options, createMockDiscoveryService([]));
      const client = getClient(service);
      vi.mocked(client.registerExtension).mockRejectedValueOnce(new Error("Network error"));

      service.onApplicationBootstrap();
      await fireListeningEvent(service);

      expect(onAutoRegister).toHaveBeenCalledWith([
        { extensionName: "core", systemVersion: "v1", success: false, error: "Network error" },
      ]);
    });

    it("should report every target as failed when app token issuance fails", async () => {
      const onAutoRegister = vi.fn();
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
        autoRegisterMaxAttempts: 1,
        onAutoRegister,
      };
      const extensions: ExtensionMetadata[] = [
        { name: "calendar", systemVersion: "v1", exclusive: false, instance: {}, functions: [] },
        { name: "messaging", systemVersion: "v2", exclusive: false, instance: {}, functions: [] },
      ];
      const service = createService(options, createMockDiscoveryService(extensions));
      const client = getClient(service);
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(createNativeTokenError("Token denied"));

      await (service as any).autoRegisterExtensions();

      expect(client.registerExtension).not.toHaveBeenCalled();
      expect(onAutoRegister).toHaveBeenCalledWith([
        {
          extensionName: "calendar",
          systemVersion: "v1",
          success: false,
          error: "Token denied",
        },
        {
          extensionName: "messaging",
          systemVersion: "v2",
          success: false,
          error: "Token denied",
        },
      ]);
    });

    it("should retry transient registration failures before reporting success", async () => {
      const onAutoRegister = vi.fn();
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
        autoRegisterMaxAttempts: 2,
        autoRegisterInitialBackoffMs: 1,
        onAutoRegister,
      };

      const service = createService(options, createMockDiscoveryService([]));
      const client = getClient(service);
      vi.mocked(client.registerExtension)
        .mockResolvedValueOnce({
          success: false,
          errorMessage:
            "saga register_extension failed at step register_extension: getFunctions failed: App server request failed",
        })
        .mockResolvedValueOnce({ success: true });

      await (service as any).autoRegisterExtensions();

      expect(client.registerExtension).toHaveBeenCalledTimes(2);
      expect(onAutoRegister).toHaveBeenCalledTimes(1);
      expect(onAutoRegister).toHaveBeenCalledWith([
        { extensionName: "core", systemVersion: "v1", success: true },
      ]);
    });
  });

  // ============================================
  // Token caching
  // ============================================

  describe("token caching", () => {
    it("should call issueToken only once across multiple registerExtensions calls", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
      };

      const service = createService(options, createMockDiscoveryService([]));

      await (service as any).autoRegisterExtensions();
      await (service as any).autoRegisterExtensions();

      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect(getTokenFetchRequest(0).method).toBe("issueToken");
    });

    it("should use refreshToken when cached token is about to expire", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
      };

      const service = createService(options, createMockDiscoveryService([]));
      await (service as any).autoRegisterExtensions();

      expireCachedAppToken(service);
      await (service as any).autoRegisterExtensions();

      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
      expect(getTokenFetchRequest(0).method).toBe("issueToken");
      expect(getTokenFetchRequest(1)).toEqual({
        method: "refreshToken",
        params: { refreshToken: "mock-refresh-token" },
      });
    });

    it("should fall back to issueToken when refreshToken fails", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
      };

      const service = createService(options, createMockDiscoveryService([]));
      await (service as any).autoRegisterExtensions();

      expireCachedAppToken(service);
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(createNativeTokenError("Unauthorized"));
      await (service as any).autoRegisterExtensions();

      expect(globalThis.fetch).toHaveBeenCalledTimes(3);
      expect(getTokenFetchRequest(0).method).toBe("issueToken");
      expect(getTokenFetchRequest(1).method).toBe("refreshToken");
      expect(getTokenFetchRequest(2).method).toBe("issueToken");
    });
  });

  describe("debug logging", () => {
    it("should redact sensitive request and output fields", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        debug: true,
      };

      const discoveryService = createMockDiscoveryService([]);
      const service = createService(options, discoveryService);
      const logger = (service as any).logger as {
        debug: ReturnType<typeof vi.fn>;
      };

      (discoveryService as any).getFunction = vi.fn().mockReturnValue({
        handler: vi.fn().mockResolvedValue({
          ok: true,
          authToken: "result-auth-token",
          nested: {
            accessToken: "nested-access-token",
            private_key: "synthetic-output-key",
          },
        }),
      });

      const result = await service.handleFunctionCall({
        method: "extension.messaging.thread.sync",
        context: {
          channelId: "ch-1",
          authToken: "request-auth-token",
          apiCredentials: {
            accessKey: "access-key",
            secretKey: "secret-key",
          },
        } as never,
        params: {
          refreshToken: "refresh-token-123",
          plainText: "hello",
          config: { privateKey: "synthetic-request-key", privateKeyId: "key-1" },
        },
      });

      expect(logger.debug).toHaveBeenNthCalledWith(
        1,
        "Calling function: extension.messaging.thread.sync"
      );
      expect(logger.debug).toHaveBeenNthCalledWith(
        2,
        'Request: {"method":"extension.messaging.thread.sync","context":{"channelId":"ch-1","authToken":"[REDACTED]","apiCredentials":"[REDACTED]"},"params":{"refreshToken":"[REDACTED]","plainText":"hello","config":{"privateKey":"[REDACTED]","privateKeyId":"key-1"}}}'
      );
      expect(logger.debug).toHaveBeenNthCalledWith(
        3,
        'Output: {"ok":true,"authToken":"[REDACTED]","nested":{"accessToken":"[REDACTED]","private_key":"[REDACTED]"}}'
      );
      expect(result.result).toEqual({
        ok: true,
        authToken: "result-auth-token",
        nested: { accessToken: "nested-access-token", private_key: "synthetic-output-key" },
      });
      expect(JSON.stringify(logger.debug.mock.calls)).not.toMatch(/synthetic-(request|output)-key/);
    });
  });

  it("redacts arbitrary resolver inputs, outputs, and errors", async () => {
    const discovery = createMockDiscoveryService([]);
    const service = createService(
      { appId: "test-app", appSecret: "test-secret", debug: true },
      discovery
    );
    const handler = vi.fn().mockResolvedValue({
      authorizationUrl: "https://example.com/auth",
      tokenUrl: { value: "https://example.com/private-marker", secret: true },
    });
    (discovery as any).getFunction = vi.fn().mockReturnValue({ handler });
    const request = {
      method: "extension.oauth.connection.resolveAuthConfig",
      context: { config: { tenant: "private-marker" } } as never,
      params: {},
    };
    const response = await service.handleFunctionCall(request);
    expect(response.result).toHaveProperty("tokenUrl.value", "https://example.com/private-marker");
    handler.mockRejectedValueOnce(new Error("private-marker"));
    await expect(service.handleFunctionCall(request)).rejects.toThrow(
      "OAuth connection resolver failed"
    );
    expect(JSON.stringify((service as any).logger.debug.mock.calls)).not.toContain(
      "private-marker"
    );
  });

  describe("function discovery", () => {
    it("publishes the same Issue filter and patch constraints in Nest and Simple getFunctions", async () => {
      @Extension("issue")
      class IssueFunctions {
        @Func("core.searchIssues")
        @InputSchema(IssueSearchIssuesInputSchema)
        search() {}

        @Func("core.updateIssue")
        @InputSchema(IssueUpdateIssueInputSchema)
        update() {}
      }

      const options = { appId: "test-app", appSecret: "test-secret", autoRegister: false };
      const discovery = new ExtensionDiscoveryService(
        {
          getProviders: () => [{ instance: new IssueFunctions(), metatype: IssueFunctions }],
        } as unknown as DiscoveryService,
        new Reflector()
      );
      discovery.onModuleInit();
      const nest = createService(options, discovery);
      const simpleApp = new ChannelApp(options)
        .function("issue.core.searchIssues", IssueSearchIssuesInputSchema, async () => ({}))
        .function("issue.core.updateIssue", IssueUpdateIssueInputSchema, async () => ({}));
      const module = await Test.createTestingModule({ imports: [simpleApp.toModule()] }).compile();

      try {
        const simple = module.get(ChannelAppSimpleService);
        const registry = getExtensionFunctionSchemas();
        for (const service of [nest, simple]) {
          const { functions } = service.getFunctions().result;
          const input = (method: string) =>
            functions.find((entry) => entry.name === `extension.issue.core.${method}`)?.inputSchema;
          for (const key of ["assigneeIds", "states", "tagIds"]) {
            expect(input("searchIssues")).toHaveProperty(["properties", key, "uniqueItems"], true);
          }
          expect(input("updateIssue")).toHaveProperty("properties.fields.items.oneOf.length", 3);
          for (const method of ["searchIssues", "updateIssue"]) {
            const name = `extension.issue.core.${method}`;
            expect(input(method)).toEqual(
              registry.find((entry) => entry.name === name)?.inputSchema
            );
          }
        }
      } finally {
        await module.close();
      }
    });

    it.each([false, true])(
      "should preserve deprecation through discovery and calls (extension: %s)",
      async (isExtension) => {
        class Functions {
          @Func({ name: "legacy", deprecated: true })
          legacy() {
            return { ok: true };
          }

          @Func({ name: "current", deprecated: false })
          current() {}

          @Func("unchanged")
          unchanged() {}

          @Func({ name: "hidden", deprecated: true, hidden: true })
          hidden() {}

          @TestFunc({ deprecated: true })
          seed() {}
        }

        if (isExtension) Extension("calendar")(Functions);
        const module = await Test.createTestingModule({
          imports: [DiscoveryModule],
          providers: [
            {
              provide: ExtensionDiscoveryService,
              useFactory: (discovery: DiscoveryService, reflector: Reflector) =>
                new ExtensionDiscoveryService(discovery, reflector),
              inject: [DiscoveryService, Reflector],
            },
            Functions,
          ],
        }).compile();

        try {
          await module.init();
          const discovery = module.get(ExtensionDiscoveryService);
          const service = createService({ appId: "test-app", appSecret: "test-secret" }, discovery);
          const prefix = isExtension ? "extension.calendar." : "";
          const request = { context: {} as never, params: {} };
          const response = await service.handleFunctionCall({
            ...request,
            method: "extension.core.function.getFunctions",
          });

          expect(response).toEqual({
            result: {
              functions: [
                { name: `${prefix}legacy`, inputSchema: { type: "object" }, deprecated: true },
                { name: `${prefix}current`, inputSchema: { type: "object" }, deprecated: false },
                { name: `${prefix}unchanged`, inputSchema: { type: "object" } },
              ],
              success: true,
              errorMessage: "",
            },
          });
          const testResponse = await service.handleFunctionCall({
            ...request,
            method: "extension.core.function.getTestFunctions",
          });
          expect(testResponse.result).toEqual({
            functions: [
              { name: `${prefix}test.seed`, inputSchema: { type: "object" }, deprecated: true },
            ],
            success: true,
            errorMessage: "",
          });
          expect(ProtoFunctionSchemas.GetFunctionsResultProtoSchema.parse(response.result)).toEqual(
            response.result
          );
          await expect(
            service.handleFunctionCall({ ...request, method: `${prefix}legacy` })
          ).resolves.toEqual({ result: { ok: true } });
        } finally {
          await module.close();
        }
      }
    );

    it("should invoke a hidden function by its full name", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
      };
      const discoveryService = createMockDiscoveryService([]);
      const service = createService(options, discoveryService);
      const handler = vi.fn().mockResolvedValue({ ok: true });

      (discoveryService as any).getFunction = vi.fn().mockReturnValue({
        fullName: "internal.ping",
        hidden: true,
        handler,
      });

      await expect(
        service.handleFunctionCall({
          method: "internal.ping",
          context: {
            caller: { type: "system", id: "internal-service" },
          } as never,
          params: {},
        })
      ).resolves.toEqual({ result: { ok: true } });
      expect(handler).toHaveBeenCalledWith(
        { caller: { type: "system", id: "internal-service" } },
        {}
      );
    });

    it("should keep test functions out of getFunctions", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
      };
      const discoveryService = createMockDiscoveryService([]);
      const service = createService(options, discoveryService);

      (discoveryService as any).getPublicFunctions = vi.fn().mockReturnValue([
        {
          fullName: "extension.order.getOrder",
          inputJsonSchema: { type: "object" },
        },
      ]);
      (discoveryService as any).getTestFunctions = vi.fn().mockReturnValue([
        {
          fullName: "extension.order.createTestOrder",
          inputJsonSchema: { type: "object" },
          test: true,
        },
      ]);

      await expect(
        service.handleFunctionCall({
          method: "extension.core.function.getFunctions",
          context: {} as never,
          params: {},
        })
      ).resolves.toEqual({
        result: {
          functions: [
            {
              name: "extension.order.getOrder",
              inputSchema: { type: "object" },
            },
          ],
          success: true,
          errorMessage: "",
        },
      });
    });

    it("should expose test functions through getTestFunctions", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
      };
      const discoveryService = createMockDiscoveryService([]);
      const service = createService(options, discoveryService);

      (discoveryService as any).getTestFunctions = vi.fn().mockReturnValue([
        {
          fullName: "extension.order.createTestOrder",
          description: "Create a test order",
          inputJsonSchema: { type: "object" },
          outputJsonSchema: { type: "object" },
          test: true,
        },
      ]);

      await expect(
        service.handleFunctionCall({
          method: "extension.core.function.getTestFunctions",
          context: {} as never,
          params: {},
        })
      ).resolves.toEqual({
        result: {
          functions: [
            {
              name: "extension.order.createTestOrder",
              description: "Create a test order",
              inputSchema: { type: "object" },
              outputSchema: { type: "object" },
            },
          ],
          success: true,
          errorMessage: "",
        },
      });
    });
  });

  describe("function call errors", () => {
    it("should serialize typed function call errors as JSON-RPC errors", async () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
      };
      const discoveryService = createMockDiscoveryService([]);
      const service = createService(options, discoveryService);

      (discoveryService as any).getFunction = vi.fn().mockReturnValue({
        handler: vi.fn().mockRejectedValue(new FunctionCallNotFoundError("order not found")),
      });

      await expect(
        service.handleFunctionCall({
          method: "extension.wms.core.getOrder",
          context: {
            app: { id: "app-1" },
            channel: { id: "ch-1" },
            caller: { id: "user-1", type: "user" },
          },
          params: { orderId: "missing" },
        })
      ).resolves.toEqual({
        error: {
          code: 3,
          message: "order not found",
        },
      });
    });
  });

  // ============================================
  // getRegisteredVersions
  // ============================================

  describe("getRegisteredVersions", () => {
    it("should return default version when no extensions and autoRegister is true", () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
      };

      const service = createService(options, createMockDiscoveryService([]));

      expect(service.getRegisteredVersions()).toEqual(["v1"]);
    });

    it("should return empty array when no extensions and autoRegister is false", () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: false,
      };

      const service = createService(options, createMockDiscoveryService([]));

      expect(service.getRegisteredVersions()).toEqual([]);
    });

    it("should return versions from discovered extensions", () => {
      const options: ChannelAppModuleOptions = {
        appId: "test-app",
        appSecret: "test-secret",
        autoRegister: true,
      };

      const extensions: ExtensionMetadata[] = [
        { name: "calendar", systemVersion: "v2", exclusive: false, instance: {}, functions: [] },
      ];
      const service = createService(options, createMockDiscoveryService(extensions));

      expect(service.getRegisteredVersions()).toEqual(["v2"]);
    });
  });

  // ============================================
  // Static constants
  // ============================================

  describe("static constants", () => {
    it("should expose CORE_EXTENSION_NAME as 'core'", () => {
      expect(ChannelAppService.CORE_EXTENSION_NAME).toBe("core");
    });

    it("should expose DEFAULT_SYSTEM_VERSION as 'v1'", () => {
      expect(ChannelAppService.DEFAULT_SYSTEM_VERSION).toBe("v1");
    });
  });
});

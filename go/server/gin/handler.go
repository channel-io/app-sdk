package gin

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"time"

	"github.com/channel-io/app-sdk/go/appsdk"
	"github.com/channel-io/app-sdk/go/internal/signingkey"
	"github.com/channel-io/app-sdk/go/native"
	"github.com/channel-io/app-sdk/go/signing"
	ginlib "github.com/gin-gonic/gin"
)

const (
	DefaultRoute    = "/functions/:version"
	SignatureHeader = "x-signature"
)

type RequestHandler interface {
	HandleRequest(ctx context.Context, req appsdk.FunctionRequest) appsdk.FunctionResponse
}

type Handler struct {
	requestHandler       RequestHandler
	signingKey           string
	signingKeyOverlap    signingkey.Overlap
	managedRotation      *signing.ManagedRotation
	managedRotationAppID string
	validateSignature    bool
	autoRegistrar        *native.AutoRegistrar
	signatureStatus      int
	signatureBody        any
	requestContext       RequestContextFunc
	autoRegisterDelay    time.Duration
	autoRegisterTries    int
	autoRegisterBack     time.Duration
}

type config struct {
	route                string
	engine               *ginlib.Engine
	signingKey           string
	signingKeyOverlap    signingkey.Overlap
	managedRotation      *signing.ManagedRotation
	managedRotationAppID string
	validateSignature    bool
	autoRegistrar        *native.AutoRegistrar
	autoRegister         bool
	autoRegisterCfg      native.AutoRegisterConfig
	signatureStatus      int
	signatureBody        any
	requestContext       RequestContextFunc
	autoRegisterDelay    time.Duration
	autoRegisterTries    int
	autoRegisterBack     time.Duration
	autoRegisterRetrySet bool
}

type Option func(*config)

type AutoRegisterOption func(*native.AutoRegisterConfig)

type RequestContextFunc func(ctx context.Context, body []byte) context.Context

func WithSignature(signingKey string) Option {
	return func(c *config) {
		c.signingKey = signingKey
		c.managedRotation = nil
		c.signingKeyOverlap = signingkey.Overlap{}
		c.validateSignature = signingKey != ""
	}
}

// WithSignatureRotation enables verification with the new key and temporarily accepts
// the old key until expiresAt. Both keys are configured by the application.
func WithSignatureRotation(newKey, oldKey string, expiresAt time.Time) Option {
	return func(c *config) {
		c.validateSignature = true
		c.signingKey = ""
		c.managedRotation = nil
		c.signingKeyOverlap = signingkey.Overlap{}
		if signingkey.ValidRotationKey(newKey) {
			c.signingKey = newKey
			c.signingKeyOverlap = signingkey.Overlap{Key: oldKey, ExpiresAt: expiresAt}
		}
	}
}

// WithManagedSignature verifies local keys against the live App Store policy for appID.
func WithManagedSignature(appID, primaryKey string, rotation signing.ManagedRotation) Option {
	return func(c *config) {
		c.validateSignature = true
		c.signingKey = primaryKey
		c.managedRotation = &rotation
		c.managedRotationAppID = appID
	}
}

func WithSignatureError(status int, body any) Option {
	return func(c *config) {
		if status > 0 {
			c.signatureStatus = status
		}
		if body != nil {
			c.signatureBody = body
		}
	}
}

func WithRequestContext(fn RequestContextFunc) Option {
	return func(c *config) {
		c.requestContext = fn
	}
}

func WithRoute(route string) Option {
	return func(c *config) {
		if route != "" {
			c.route = route
		}
	}
}

func WithEngine(engine *ginlib.Engine) Option {
	return func(c *config) {
		c.engine = engine
	}
}

func WithAutoRegistrar(registrar *native.AutoRegistrar) Option {
	return func(c *config) {
		c.autoRegistrar = registrar
	}
}

func WithAutoRegister(opts ...AutoRegisterOption) Option {
	return func(c *config) {
		c.autoRegister = true
		for _, opt := range opts {
			if opt != nil {
				opt(&c.autoRegisterCfg)
			}
		}
	}
}

func WithAutoRegisterConfig(autoRegisterConfig native.AutoRegisterConfig) Option {
	return func(c *config) {
		c.autoRegister = true
		c.autoRegisterCfg = autoRegisterConfig
	}
}

func WithAutoRegisterClient(client *native.Client) AutoRegisterOption {
	return func(c *native.AutoRegisterConfig) {
		c.Client = client
	}
}

func WithAutoRegisterTokenManager(tokenManager *native.TokenManager) AutoRegisterOption {
	return func(c *native.AutoRegisterConfig) {
		c.TokenManager = tokenManager
	}
}

func WithAutoRegisterResult(handler func([]native.AutoRegisterResult)) AutoRegisterOption {
	return func(c *native.AutoRegisterConfig) {
		c.OnResult = handler
	}
}

func WithAppStoreURL(appStoreURL string) AutoRegisterOption {
	return func(c *native.AutoRegisterConfig) {
		c.AppStoreURL = appStoreURL
	}
}

func WithAutoRegisterDelay(delay time.Duration) Option {
	return func(c *config) {
		c.autoRegisterDelay = delay
	}
}

func WithAutoRegisterRetry(maxAttempts int, initialBackoff time.Duration) Option {
	return func(c *config) {
		c.autoRegisterRetrySet = true
		if maxAttempts > 0 {
			c.autoRegisterTries = maxAttempts
		}
		if initialBackoff > 0 {
			c.autoRegisterBack = initialBackoff
		}
	}
}

func New(app *appsdk.App, opts ...Option) *Handler {
	return newHandler(app, app, opts...)
}

func NewHandler(handler RequestHandler, opts ...Option) *Handler {
	return newHandler(nil, handler, opts...)
}

func newHandler(app *appsdk.App, requestHandler RequestHandler, opts ...Option) *Handler {
	cfg := newConfig(opts...)
	return newHandlerWithConfig(app, requestHandler, cfg)
}

func newHandlerWithConfig(app *appsdk.App, requestHandler RequestHandler, cfg config) *Handler {
	autoRegisterTries := cfg.autoRegisterTries
	autoRegisterBack := cfg.autoRegisterBack
	if cfg.autoRegister && cfg.autoRegistrar == nil && app != nil {
		autoRegisterCfg := cfg.autoRegisterCfg
		autoRegisterCfg.App = app
		if cfg.autoRegisterRetrySet {
			if cfg.autoRegisterTries > 0 {
				autoRegisterCfg.MaxAttempts = cfg.autoRegisterTries
			}
			if cfg.autoRegisterBack > 0 {
				autoRegisterCfg.InitialBackoff = cfg.autoRegisterBack
			}
			autoRegisterTries = 1
			autoRegisterBack = 0
		}
		cfg.autoRegistrar = native.NewAutoRegistrar(autoRegisterCfg)
	}

	return &Handler{
		requestHandler:       requestHandler,
		signingKey:           cfg.signingKey,
		signingKeyOverlap:    cfg.signingKeyOverlap,
		managedRotation:      cfg.managedRotation,
		managedRotationAppID: cfg.managedRotationAppID,
		validateSignature:    cfg.validateSignature,
		autoRegistrar:        cfg.autoRegistrar,
		signatureStatus:      cfg.signatureStatus,
		signatureBody:        cfg.signatureBody,
		requestContext:       cfg.requestContext,
		autoRegisterDelay:    cfg.autoRegisterDelay,
		autoRegisterTries:    autoRegisterTries,
		autoRegisterBack:     autoRegisterBack,
	}
}

func newConfig(opts ...Option) config {
	cfg := config{
		route:             DefaultRoute,
		signatureStatus:   http.StatusUnauthorized,
		signatureBody:     ginlib.H{"error": "invalid signature"},
		autoRegisterTries: 1,
	}
	for _, opt := range opts {
		if opt != nil {
			opt(&cfg)
		}
	}
	return cfg
}

func (h *Handler) Handle(ctx *ginlib.Context) {
	if h.requestHandler == nil {
		ctx.JSON(http.StatusInternalServerError, ginlib.H{"error": "function handler is not configured"})
		return
	}

	body, err := ctx.GetRawData()
	if err != nil {
		ctx.JSON(http.StatusBadRequest, ginlib.H{"error": err.Error()})
		return
	}
	if h.validateSignature {
		valid, err := h.verifySignature(ctx.Request.Context(), ctx.GetHeader(SignatureHeader), body)
		if err != nil {
			ctx.JSON(http.StatusServiceUnavailable, ginlib.H{"error": "Signing Key policy unavailable"})
			return
		}
		if !valid {
			ctx.JSON(h.signatureStatus, h.signatureBody)
			return
		}
	}

	var req appsdk.FunctionRequest
	if err := json.Unmarshal(body, &req); err != nil {
		ctx.JSON(http.StatusBadRequest, appsdk.ErrorResponse(appsdk.NewError(appsdk.CodeBadRequest, "parseError", "failed to parse function request")))
		return
	}

	requestCtx := ctx.Request.Context()
	if h.requestContext != nil {
		requestCtx = h.requestContext(requestCtx, body)
	}
	ctx.JSON(http.StatusOK, h.requestHandler.HandleRequest(requestCtx, req))
}

func (h *Handler) AutoRegister(ctx context.Context) []native.AutoRegisterResult {
	if h.autoRegistrar == nil {
		return nil
	}
	if h.autoRegisterDelay > 0 {
		timer := time.NewTimer(h.autoRegisterDelay)
		select {
		case <-ctx.Done():
			timer.Stop()
			return h.autoRegistrar.Register(ctx)
		case <-timer.C:
		}
	}

	attempts := h.autoRegisterTries
	if attempts <= 0 {
		attempts = 1
	}
	backoff := h.autoRegisterBack
	var results []native.AutoRegisterResult
	for attempt := 1; attempt <= attempts; attempt++ {
		results = h.autoRegistrar.Register(ctx)
		if autoRegisterSucceeded(results) || attempt == attempts || backoff <= 0 {
			return results
		}
		timer := time.NewTimer(backoff)
		select {
		case <-ctx.Done():
			timer.Stop()
			return results
		case <-timer.C:
			backoff *= 2
		}
	}
	return results
}

func (h *Handler) HasAutoRegistrar() bool {
	return h.autoRegistrar != nil
}

func (h *Handler) verifySignature(ctx context.Context, signature string, body []byte) (bool, error) {
	verify := func(key string) bool { return VerifySignature(signature, key, body) }
	if h.managedRotation != nil {
		return signing.VerifyManagedRotation(ctx, h.managedRotationAppID, h.signingKey, *h.managedRotation, verify)
	}
	overlap := h.signingKeyOverlap
	return verify(h.signingKey) || (overlap.Active(time.Now()) && verify(overlap.Key)), nil
}

func VerifySignature(signature string, signingKey string, body []byte) bool {
	key, err := hex.DecodeString(signingKey)
	if err != nil || len(key) == 0 {
		return false
	}
	mac := hmac.New(sha256.New, key)
	_, _ = mac.Write(body)
	expected := base64.StdEncoding.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(expected), []byte(signature))
}

func autoRegisterSucceeded(results []native.AutoRegisterResult) bool {
	if len(results) == 0 {
		return false
	}
	for _, result := range results {
		if !result.Success {
			return false
		}
	}
	return true
}

// Package signing integrates local verification keys with the App Store policy.
package signing

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/channel-io/app-sdk/go/internal/signingkey"
)

type Policy struct {
	AppID             string    `json:"appId"`
	ActiveKeyID       string    `json:"activeKeyId"`
	RetiringKeyID     string    `json:"retiringKeyId"`
	RetiringExpiresAt time.Time `json:"retiringExpiresAt"`
}

type PolicyLoader func(context.Context) (Policy, error)
type AppAccessTokenProvider func(context.Context) (string, error)

type ManagedRotation struct {
	CandidateKey string
	LoadPolicy   PolicyLoader
}

// NewPolicyLoader uses only App Store's configured HTTPS origin. Redirects never receive the token.
func NewPolicyLoader(appStoreURL string, client *http.Client, token AppAccessTokenProvider) (PolicyLoader, error) {
	origin, err := url.Parse(appStoreURL)
	if err != nil || origin.Scheme != "https" || origin.Host == "" || origin.User != nil || token == nil {
		return nil, errors.New("Signing Key policy requires an HTTPS App Store endpoint and token provider")
	}
	endpoint := &url.URL{Scheme: origin.Scheme, Host: origin.Host, Path: "/public/v1/signing-key-policy"}
	policyClient := http.Client{Timeout: 5 * time.Second}
	if client != nil {
		policyClient.Transport = client.Transport
	}
	policyClient.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	return func(ctx context.Context) (Policy, error) {
		ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
		defer cancel()
		bearer, err := token(ctx)
		if err != nil {
			return Policy{}, errors.New("Signing Key policy authentication unavailable")
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint.String(), nil)
		if err != nil {
			return Policy{}, err
		}
		req.Header.Set("Authorization", "Bearer "+bearer)
		req.Header.Set("Cache-Control", "no-store")
		response, err := policyClient.Do(req)
		if err != nil {
			return Policy{}, errors.New("Signing Key policy lookup failed")
		}
		defer response.Body.Close()
		var policy Policy
		if response.StatusCode != http.StatusOK || json.NewDecoder(io.LimitReader(response.Body, 4096)).Decode(&policy) != nil {
			return Policy{}, errors.New("Signing Key policy lookup failed")
		}
		return policy, nil
	}, nil
}

// VerifyManagedRotation requires both a valid local MAC and the live App Store policy.
func VerifyManagedRotation(ctx context.Context, appID, primary string, rotation ManagedRotation, verify func(string) bool) (bool, error) {
	if appID == "" || !signingkey.ValidRotationKey(primary) {
		return false, nil
	}
	key := primary
	if !verify(key) {
		key = rotation.CandidateKey
		if !signingkey.ValidRotationKey(key) || !verify(key) {
			return false, nil
		}
	}
	if rotation.LoadPolicy == nil {
		return false, errors.New("Signing Key policy loader is required")
	}
	policy, err := rotation.LoadPolicy(ctx)
	if err != nil {
		return false, err
	}
	if policy.AppID != appID || len(policy.ActiveKeyID) != 32 {
		return false, nil
	}
	activeKeyID, err := hex.DecodeString(policy.ActiveKeyID)
	if err != nil || hex.EncodeToString(activeKeyID) != policy.ActiveKeyID {
		return false, nil
	}
	digest := sha256.Sum256([]byte(strings.ToLower(key)))
	keyID := hex.EncodeToString(digest[:16])
	return keyID == policy.ActiveKeyID ||
		(keyID == policy.RetiringKeyID && time.Now().Before(policy.RetiringExpiresAt)), nil
}

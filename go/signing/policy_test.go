package signing

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"strings"
	"testing"
	"time"
)

func TestManagedPolicyVerifiesOnlyAuthorizedLocalKeys(t *testing.T) {
	active, previous := strings.Repeat("ab", 32), strings.Repeat("cd", 32)
	id := func(key string) string {
		hash := sha256.Sum256([]byte(key))
		return hex.EncodeToString(hash[:16])
	}
	now := time.Now()
	policy := Policy{AppID: "app", ActiveKeyID: id(active), RetiringKeyID: id(previous), RetiringExpiresAt: now.Add(time.Minute)}
	loadCount := 0
	rotation := ManagedRotation{CandidateKey: previous, LoadPolicy: func(context.Context) (Policy, error) {
		loadCount++
		return policy, nil
	}}
	check := func(key string, want bool) {
		t.Helper()
		valid, err := VerifyManagedRotation(context.Background(), "app", active, rotation, func(candidate string) bool { return key == candidate })
		if err != nil || valid != want {
			t.Fatalf("valid=%t, err=%v, want valid=%t", valid, err, want)
		}
	}
	check("invalid", false)
	if loadCount != 0 {
		t.Fatal("invalid signatures must not query policy")
	}
	check(active, true)
	check(previous, true)
	policy.ActiveKeyID = strings.Repeat("z", 32)
	check(previous, false)
	policy.ActiveKeyID = id(active)
	policy.RetiringExpiresAt = now
	check(previous, false)
	check(active, true)
	policy.AppID = "other"
	check(active, false)

	rotation.LoadPolicy = func(context.Context) (Policy, error) {
		return Policy{}, errors.New("unavailable")
	}
	valid, err := VerifyManagedRotation(context.Background(), "app", active, rotation, func(candidate string) bool { return candidate == active })
	if valid || err == nil {
		t.Fatal("policy failure must deny even a locally valid key")
	}
}

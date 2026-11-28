package signingkey

import (
	"encoding/hex"
	"time"
)

// Overlap is a second verification key accepted only before ExpiresAt.
type Overlap struct {
	Key       string
	ExpiresAt time.Time
}

// ValidRotationKey reports whether the key has App Store's dedicated key format.
func ValidRotationKey(key string) bool {
	if len(key) != 64 {
		return false
	}
	_, err := hex.DecodeString(key)
	return err == nil
}

func (o Overlap) Active(now time.Time) bool {
	return len(o.Key) == 64 && now.Before(o.ExpiresAt)
}

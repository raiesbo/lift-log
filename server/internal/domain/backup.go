package domain

import (
	"encoding/json"
	"time"
)

// Backup is one snapshot of a client's whole local database. Payload is stored and returned
// verbatim — the server never interprets its contents, only the envelope fields around it.
type Backup struct {
	Id            string          `json:"id"`
	UserId        string          `json:"-"`
	FormatVersion int             `json:"formatVersion"`
	SizeBytes     int             `json:"sizeBytes"`
	DeviceLabel   *string         `json:"deviceLabel,omitempty"`
	CreatedAt     time.Time       `json:"createdAt"`
	Payload       json.RawMessage `json:"payload,omitempty"`
}

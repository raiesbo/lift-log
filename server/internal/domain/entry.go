package domain

import "encoding/json"

// Entry is one synced record, in the client's own wire shape. The server reads the envelope and
// never the data: a client schema change must not need a server deploy.
type Entry struct {
	Kind      string          `json:"kind"`
	Id        string          `json:"id"`
	UpdatedAt int64           `json:"updatedAt"`
	Deleted   bool            `json:"deleted"`
	Data      json.RawMessage `json:"data,omitempty"`
	// The order the server stored it in, per user — what a cursor counts. Never sent.
	Seq int64 `json:"-"`
}

package infrastructure

import (
	"net"
	"net/http"
	"sync"
	"time"
)

// rateLimiter is a per-client token bucket, in memory. Enough for a single instance; several
// instances behind a load balancer would each grant the full allowance.
//
// Clients are keyed by RemoteAddr. Behind a reverse proxy that is the proxy's address, so every
// user would share one bucket — trusting X-Forwarded-For needs to know which proxy to trust.
type rateLimiter struct {
	mu      sync.Mutex
	buckets map[string]*bucket
	burst   float64
	refill  time.Duration
	now     func() time.Time
}

type bucket struct {
	tokens float64
	seen   time.Time
}

// Swept only past this size, so a quiet server never pays for it and a flood of addresses
// can't grow the map without bound.
const maxTrackedClients = 10_000

func newRateLimiter(burst int, refill time.Duration) *rateLimiter {
	return &rateLimiter{
		buckets: map[string]*bucket{},
		burst:   float64(burst),
		refill:  refill,
		now:     time.Now,
	}
}

func (rl *rateLimiter) allow(client string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	now := rl.now()
	if len(rl.buckets) >= maxTrackedClients {
		rl.sweep(now)
	}

	b, ok := rl.buckets[client]
	if !ok {
		b = &bucket{tokens: rl.burst, seen: now}
		rl.buckets[client] = b
	}

	b.tokens = min(rl.burst, b.tokens+float64(now.Sub(b.seen))/float64(rl.refill))
	b.seen = now

	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}

// sweep drops buckets that have refilled completely, which are indistinguishable from absent ones.
func (rl *rateLimiter) sweep(now time.Time) {
	full := time.Duration(rl.burst) * rl.refill
	for client, b := range rl.buckets {
		if now.Sub(b.seen) >= full {
			delete(rl.buckets, client)
		}
	}
}

func (rl *rateLimiter) limit(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !rl.allow(clientAddress(r)) {
			w.Header().Set("Retry-After", "60")
			writeError(w, http.StatusTooManyRequests, "too many attempts — wait a minute and try again")
			return
		}
		next(w, r)
	}
}

func clientAddress(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

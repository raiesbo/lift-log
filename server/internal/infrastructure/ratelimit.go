package infrastructure

import (
	"net"
	"net/http"
	"net/netip"
	"strings"
	"sync"
	"time"
)

// rateLimiter is a per-client token bucket, in memory. Enough for a single instance; several
// instances behind a load balancer would each grant the full allowance.
type rateLimiter struct {
	mu      sync.Mutex
	buckets map[string]*bucket
	burst   float64
	refill  time.Duration
	now     func() time.Time
	client  func(*http.Request) string
}

type bucket struct {
	tokens float64
	seen   time.Time
}

// Swept only past this size, so a quiet server never pays for it and a flood of addresses
// can't grow the map without bound.
const maxTrackedClients = 10_000

func newRateLimiter(burst int, refill time.Duration, client func(*http.Request) string) *rateLimiter {
	return &rateLimiter{
		buckets: map[string]*bucket{},
		burst:   float64(burst),
		refill:  refill,
		now:     time.Now,
		client:  client,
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
		if !rl.allow(rl.client(r)) {
			w.Header().Set("Retry-After", "60")
			writeError(w, http.StatusTooManyRequests, "too many attempts — wait a minute and try again")
			return
		}
		next(w, r)
	}
}

// clientAddress names the caller for rate limiting. With proxyHops == 0 that is the connection's
// peer. Behind proxies the peer is the last proxy — on Cloud Run, Google's front end, which would put
// every caller in one bucket and let anyone lock everyone else out of signing in. Each trusted proxy
// appends the address it received the request from to X-Forwarded-For, so the caller is the entry
// proxyHops from the right; anything further left was written by the caller and can't be trusted.
//
// An IPv6 caller is keyed by its /64, the block one subscriber is usually given, so walking the
// addresses inside it does not mint fresh buckets.
func clientAddress(proxyHops int) func(*http.Request) string {
	return func(r *http.Request) string {
		if proxyHops > 0 {
			if addr, ok := forwardedFor(r, proxyHops); ok {
				return bucketKey(addr)
			}
		}
		host, _, err := net.SplitHostPort(r.RemoteAddr)
		if err != nil {
			host = r.RemoteAddr
		}
		if addr, err := netip.ParseAddr(host); err == nil {
			return bucketKey(addr)
		}
		return host
	}
}

func forwardedFor(r *http.Request, proxyHops int) (netip.Addr, bool) {
	var hops []string
	for _, header := range r.Header.Values("X-Forwarded-For") {
		hops = append(hops, strings.Split(header, ",")...)
	}
	if len(hops) < proxyHops {
		return netip.Addr{}, false
	}
	addr, err := netip.ParseAddr(strings.TrimSpace(hops[len(hops)-proxyHops]))
	if err != nil {
		return netip.Addr{}, false
	}
	return addr, true
}

func bucketKey(addr netip.Addr) string {
	addr = addr.Unmap()
	if addr.Is6() {
		return netip.PrefixFrom(addr, 64).Masked().String()
	}
	return addr.String()
}

package infrastructure

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func requestFrom(remoteAddr string, forwardedFor ...string) *http.Request {
	r := httptest.NewRequest(http.MethodPost, "/v1/auth/google", nil)
	r.RemoteAddr = remoteAddr
	for _, value := range forwardedFor {
		r.Header.Add("X-Forwarded-For", value)
	}
	return r
}

func TestClientAddressUsesThePeerWithoutTrustedProxies(t *testing.T) {
	key := clientAddress(0)(requestFrom("203.0.113.7:5000", "198.51.100.1"))
	if key != "203.0.113.7" {
		t.Fatalf("got %q; a forwarded address must be ignored when no proxy is trusted", key)
	}
}

func TestClientAddressTakesTheEntryTheTrustedProxyAppended(t *testing.T) {
	for name, tc := range map[string]struct {
		hops      int
		forwarded []string
		want      string
	}{
		"one proxy":                      {1, []string{"203.0.113.7"}, "203.0.113.7"},
		"a caller-written entry on left": {1, []string{"10.0.0.1, 203.0.113.7"}, "203.0.113.7"},
		"split across headers":           {1, []string{"10.0.0.1", "203.0.113.7"}, "203.0.113.7"},
		"two proxies":                    {2, []string{"10.0.0.1, 203.0.113.7, 192.0.2.9"}, "203.0.113.7"},
		"fewer entries than proxies":     {2, []string{"203.0.113.7"}, "169.254.1.1"},
		"an unreadable entry":            {1, []string{"not-an-ip"}, "169.254.1.1"},
		"no header at all":               {1, nil, "169.254.1.1"},
		"an IPv4-mapped IPv6 entry":      {1, []string{"::ffff:203.0.113.7"}, "203.0.113.7"},
	} {
		t.Run(name, func(t *testing.T) {
			key := clientAddress(tc.hops)(requestFrom("169.254.1.1:44000", tc.forwarded...))
			if key != tc.want {
				t.Fatalf("got %q, want %q", key, tc.want)
			}
		})
	}
}

func TestClientAddressGroupsAnIPv6CallerByItsSlash64(t *testing.T) {
	keyOf := clientAddress(1)
	a := keyOf(requestFrom("169.254.1.1:1", "2001:db8:1:2::1"))
	b := keyOf(requestFrom("169.254.1.1:1", "2001:db8:1:2:ffff:ffff:ffff:ffff"))
	c := keyOf(requestFrom("169.254.1.1:1", "2001:db8:1:3::1"))
	if a != b {
		t.Fatalf("two addresses in one /64 got different buckets: %q, %q", a, b)
	}
	if a == c {
		t.Fatalf("two different /64s shared a bucket: %q", a)
	}
}

// The bug this guards: behind Cloud Run's front end every request has the same peer, so keying on
// it let one caller exhaust sign-in for everybody.
func TestOneCallerExhaustingSignInDoesNotLockOutAnother(t *testing.T) {
	limiter := newRateLimiter(2, time.Minute, clientAddress(1))
	handler := limiter.limit(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusOK) })

	status := func(forwarded string) int {
		recorder := httptest.NewRecorder()
		handler(recorder, requestFrom("169.254.1.1:1", forwarded))
		return recorder.Code
	}

	for range 2 {
		status("203.0.113.7")
	}
	if got := status("203.0.113.7"); got != http.StatusTooManyRequests {
		t.Fatalf("the flooding caller got %d, want 429", got)
	}
	if got := status("198.51.100.20"); got != http.StatusOK {
		t.Fatalf("an unrelated caller got %d, want 200", got)
	}
}

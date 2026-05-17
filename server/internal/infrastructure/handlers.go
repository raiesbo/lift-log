package infrastructure

import (
	"fmt"
	"net/http"
)

func (app *Application) HealthcheckHandler(w http.ResponseWriter, r *http.Request) {
	_, err := fmt.Fprintln(w, "first endpoint")
	if err != nil {
		// ...
	}
}

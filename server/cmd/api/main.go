package main

import (
	"flag"
	"fmt"
	"net/http"

	"github.com/raiesbo/lift-log/internal/infrastructure"
)

func main() {
	var cfg infrastructure.Config

	flag.StringVar(&cfg.Env, "Environment", "development", "Applications environment (development|staging|production)")
	flag.IntVar(&cfg.Port, "Port", 4001, "HTTP port")

	flag.Parse()

	app := infrastructure.Application{
		Cfg: cfg,
	}

	srv := http.NewServeMux()
	srv.HandleFunc("/v1/healthcheck", app.HealthcheckHandler)

	if err := http.ListenAndServe(fmt.Sprintf(":%d", cfg.Port), srv); err != nil {
		panic(err)
	}
}

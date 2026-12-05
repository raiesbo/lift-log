package infrastructure

import (
	"github.com/raiesbo/lift-log/config"
	"github.com/raiesbo/lift-log/internal/usecases"
)

type Application struct {
	Cfg      Config
	Tokens   *config.TokenService
	UsersSrv *usecases.UsersService
	SyncSrv  *usecases.SyncService
}

package infrastructure

import (
	"database/sql"

	"github.com/raiesbo/lift-log/config"
	"github.com/raiesbo/lift-log/internal/usecases"
)

type Application struct {
	Cfg        Config
	DB         *sql.DB
	Tokens     *config.TokenService
	UsersSrv   *usecases.UsersService
	BackupsSrv *usecases.BackupsService
}

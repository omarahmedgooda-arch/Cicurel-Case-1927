@echo off
rem ============================================================
rem  start.bat - one click to play "Cicurel 1927"
rem  1) finds PHP   2) starts the portable MariaDB in server\
rem  3) imports the database if missing   4) starts a local
rem  web server and opens the game in the browser
rem ============================================================
title Cicurel 1927 - launcher
cd /d "%~dp0"
set PORT=8000
set DB_PORT=3307
set "MDB=%CD%\server\mariadb\bin"
set "DATA=%CD%\server\data"
set URL=http://localhost:%PORT%/

echo.
echo   =========  CICUREL 1927  =========
echo.

rem ---- 1) PHP: use the one on PATH, else the XAMPP copy --------
set PHP=php
where php >nul 2>nul
if errorlevel 1 (
    if exist "C:\xampp\php\php.exe" (
        set "PHP=C:\xampp\php\php.exe"
    ) else (
        echo   [X] PHP was not found. Install PHP 8 or XAMPP first.
        goto :fail
    )
)
echo   [OK] PHP found.

rem ---- PHP settings: the game's own small php.ini --------------
rem Windows security (Smart App Control) can block some PHP add-ons (DLL files),
rem and a blocked add-on in the normal php.ini stops PHP with an error window.
rem The game needs only one add-on, pdo_mysql, so we load just that one.
rem PHPRC tells every PHP we start (php.exe and php-cgi.exe) to use this file.
rem Ask PHP itself where it really lives (-n = without any php.ini, so no error window)
set "PHPDIR="
for /f "delims=" %%D in ('""%PHP%" -n -r "echo dirname(realpath(PHP_BINARY)) . DIRECTORY_SEPARATOR;""') do set "PHPDIR=%%D"
if not exist "%PHPDIR%ext\php_pdo_mysql.dll" (
    echo   [X] PHP's ext folder was not found next to php.exe:
    echo       %PHPDIR%ext
    goto :fail
)
set "PHPINI=%CD%\server\php"
if not exist "%PHPINI%" mkdir "%PHPINI%"
> "%PHPINI%\php.ini" echo ; made by start.bat - only what the game needs
>> "%PHPINI%\php.ini" echo extension_dir="%PHPDIR%ext"
>> "%PHPINI%\php.ini" echo extension=pdo_mysql
>> "%PHPINI%\php.ini" echo display_errors=Off
>> "%PHPINI%\php.ini" echo log_errors=On
>> "%PHPINI%\php.ini" echo memory_limit=256M
set "PHPRC=%PHPINI%"
"%PHP%" -r "exit(extension_loaded('pdo_mysql') ? 0 : 1);"
if errorlevel 1 (
    echo   [X] PHP could not load its MySQL driver: %PHPDIR%ext\php_pdo_mysql.dll
    echo       Windows security may be blocking that file. The game cannot run without it.
    goto :fail
)
echo   [OK] PHP MySQL driver loaded.

rem php-cgi.exe sits next to php.exe; Node runs the web server if both exist
set "PHPCGI="
set "USE_NODE="
set "PHPCGI=%PHPDIR%php-cgi.exe"
where node >nul 2>nul
if not errorlevel 1 if exist "%PHPCGI%" set USE_NODE=1

rem ---- 2) Database server: portable MariaDB on port 3307 -------
rem First run only: create the empty data folder (root user, no password)
if not exist "%DATA%\mysql" (
    echo   [..] First run: preparing the database folder...
    "%MDB%\mariadb-install-db.exe" --datadir="%DATA%" --port=%DB_PORT% >nul
    if errorlevel 1 (
        echo   [X] Could not prepare server\data
        goto :fail
    )
)

call :port_up %DB_PORT%
if errorlevel 1 (
    echo   [..] Starting the database server...
    rem --no-defaults: ignore any my.ini so the folder can be moved anywhere
    start "Cicurel 1927 database - close this window to stop it" /min "%MDB%\mysqld.exe" --no-defaults --datadir="%DATA%" --port=%DB_PORT% --bind-address=127.0.0.1 --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci --console
    rem Wait up to 20 seconds for it to accept connections
    for /l %%i in (1,1,20) do (
        call :port_up %DB_PORT% && goto :db_ready
        timeout /t 1 /nobreak >nul
    )
    echo   [X] The database server did not start.
    goto :fail
)
:db_ready
echo   [OK] Database server is running.

rem ---- 3) Database: import only if missing --------------------
"%PHP%" tools\setup_db.php
if errorlevel 1 goto :fail

rem ---- 4) Web server (skip if this game is already being served)
call :port_up %PORT%
if errorlevel 1 (
    echo   [..] Starting the game server on port %PORT%...
    rem Prefer Node + php-cgi (handles many requests at once);
    rem "php -S" is the fallback but can drop requests on Windows.
    if defined USE_NODE (
        start "Cicurel 1927 server - close this window to stop the game" /min node tools\server.js %PORT% "%PHPCGI%"
    ) else (
        start "Cicurel 1927 server - close this window to stop the game" /min "%PHP%" -S 127.0.0.1:%PORT% -t .
    )
    timeout /t 2 /nobreak >nul
)
echo   [OK] Game:  %URL%
echo   [OK] Admin: %URL%admin/
start "" "%URL%"
echo.
echo   To stop the game, close the two minimized "Cicurel 1927" windows.
timeout /t 6 >nul
exit /b 0

rem ---- helper: exit 0 if something answers on 127.0.0.1:<port> within 1 second
:port_up
"%PHP%" -r "exit(@fsockopen('127.0.0.1', %1, $n, $m, 1) ? 0 : 1);"
exit /b %errorlevel%

:fail
echo.
pause
exit /b 1

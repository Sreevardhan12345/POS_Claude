@echo off
setlocal enabledelayedexpansion

echo =========================================
echo POS Project Offline Setup
echo =========================================

cd /d "%~dp0"

if not exist ".venv\Scripts\activate.bat" (
    echo Creating Python virtual environment...
    python -m venv .venv
    if errorlevel 1 goto fail
) else (
    echo Python virtual environment already exists.
)

call ".venv\Scripts\activate.bat"
if errorlevel 1 goto fail

echo Installing backend dependencies from offline bundle...
pip install --no-index --find-links "%~dp0dependencies\python" -r backend\requirements.txt
if errorlevel 1 goto fail

echo Preparing frontend dependencies...
if not exist "frontend\node_modules\" (
    if exist "%~dp0dependencies\npm\node_modules\" (
        echo Copying offline frontend packages...
        xcopy "%~dp0dependencies\npm\node_modules" "frontend\node_modules" /E /I /Y /Q
        if errorlevel 1 goto fail
    ) else (
        echo WARNING: Offline frontend packages not found in dependencies\npm\node_modules.
        echo Please copy the folder manually or install packages from a network-connected machine.
    )
) else (
    echo frontend\node_modules already exists.
)

echo Running Django migrations...
python backend\manage.py migrate
if errorlevel 1 goto fail

echo Creating default admin user if missing...
python backend\manage.py shell -c "from django.contrib.auth import get_user_model; User = get_user_model(); username='admin'; email='admin@example.com'; pwd='Admin123!'; user = User.objects.filter(username=username).first();\
if user:\
    print('Admin user already exists');\
else:\
    User.objects.create_superuser(username=username, email=email, password=pwd);\
    print('Admin user created with username=admin and password=Admin123!')"
if errorlevel 1 goto fail

echo.
echo Setup complete.
echo Backend: python backend\manage.py runserver
echo Frontend: cd frontend && npm start
exit /b 0

:fail
echo.
echo ERROR: Setup failed.
exit /b 1

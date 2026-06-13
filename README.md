# POS Website

This repository contains a Django REST backend and a React frontend for a point-of-sale (POS) web application.

## Structure

- `backend/`: Django project and API backend
- `frontend/`: React single-page application

## Backend setup

1. Create a Python virtual environment:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```
2. Install dependencies:
   ```powershell
   pip install -r backend\requirements.txt
   ```
3. Apply migrations and create a superuser:
   ```powershell
   python backend\manage.py migrate
   python backend\manage.py createsuperuser
   ```
4. Run the backend server:
   ```powershell
   python backend\manage.py runserver
   ```

## Frontend setup

1. Change into the frontend folder:
   ```powershell
   cd frontend
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the React development server:
   ```powershell
   npm start
   ```

## Usage

- Backend API: `http://localhost:8000/api/`
- Frontend UI: `http://localhost:3000/`

The frontend product page includes CSV import/export support.

The React app includes product management, a sale register, dashboard metrics, and sales reporting.

## Default accounts

The project does not create multiple user accounts by default, but the setup flow and scripts create an initial superuser which is treated as the store owner.

- Owner / Superuser (created by `setup.bat` or `createsuperuser`):
   - Username: `admin`
   - Email: `admin@example.com`
   - Password: `Admin123!`

- Notes:
   - The first user you create (when no users exist) is considered the `owner` and will have full permissions.
   - Additional roles supported: `manager`, `cashier`, `staff`. Create these users from the `Users` page in the UI or via the API.
   - Change the default password immediately after setup for any non-development use.

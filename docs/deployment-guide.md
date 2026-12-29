# Deployment & Windows WSL 2 Setup Guide

## Windows WSL 2 (Ubuntu) Setup
1. Install WSL 2 and Ubuntu:
   ```powershell
   wsl --install -d Ubuntu-24.04
   ```
2. Inside Ubuntu, install build tools for `isolated-vm` and `bcrypt`:
   ```bash
   sudo apt update && sudo apt install -y build-essential python3 git curl
   ```
3. Install `nvm` and Node.js 24+ (required by `isolated-vm@7.0.3`):
   ```bash
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
   nvm install 24
   nvm use 24
   ```
4. Clone/copy the project into the WSL filesystem (e.g. `~/projects/isocloud`), then run:
   ```bash
   npm run install:all
   npm run setup:env
   ```
5. Start MongoDB (via Docker Compose or local `mongod`), optionally seed demo functions, and start dev servers:
   ```bash
   docker compose up -d mongodb
   npm run seed
   npm run dev
   ```

## Docker Compose Deployment
1. Generate secrets and export `JWT_SECRET` and `SECRET_ENCRYPTION_KEY`:
   ```bash
   npm run setup:env
   ```
2. Build and start all services:
   ```bash
   docker compose up -d --build
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
   - MongoDB is kept on the internal `isocloud-internal` network (not exposed publicly).

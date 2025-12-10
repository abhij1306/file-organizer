# Installation & Setup Guide

## Prerequisites

- **Node.js**: Version 18 or higher
- **npm**: Comes with Node.js
- **Windows**: Currently Windows-only
- **Build Tools** (for native modules):
  - Visual Studio Build Tools 2019 or later
  - OR Visual Studio 2019/2022 with C++ development tools

## Step-by-Step Installation

### 1. Install Build Tools (Windows)

If you don't have Visual Studio installed:

```bash
# Option 1: Install via npm (recommended)
npm install --global windows-build-tools

# Option 2: Download Visual Studio Build Tools
# Visit: https://visualstudio.microsoft.com/downloads/
# Install "Desktop development with C++" workload
```

### 2. Clone/Download the Project

```bash
cd c:\File-organizer
```

### 3. Install Backend Dependencies

```bash
npm install
```

**If you encounter errors with `better-sqlite3`:**

```bash
# Try with legacy peer deps
npm install --legacy-peer-deps

# OR rebuild native modules
npm rebuild better-sqlite3
```

### 4. Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

### 5. Configure Environment

```bash
# Copy the example environment file
copy .env.example .env

# Edit .env and add your OpenRouter API key
notepad .env
```

Add your API key:
```
OPENROUTER_API_KEY=sk-or-v1-your-key-here
```

### 6. Run Initial Setup

```bash
npm run setup
```

This will:
- Initialize the database
- Create default watched folders
- Add sample automation rules

### 7. Start the Application

**Terminal 1 - Backend:**
```bash
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 8. Access the Application

- **Frontend UI**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **API Health Check**: http://localhost:3000/api/health

## Troubleshooting

### Issue: better-sqlite3 Won't Compile

**Solution 1**: Install Visual Studio Build Tools
```bash
npm install --global windows-build-tools
```

**Solution 2**: Use prebuilt binaries
```bash
npm install better-sqlite3 --build-from-source=false
```

**Solution 3**: Clear cache and reinstall
```bash
npm cache clean --force
Remove-Item -Recurse -Force node_modules
npm install
```

### Issue: Port Already in Use

**Backend (3000):**
```bash
# Find and kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Frontend (5173):**
```bash
# Find and kill process on port 5173
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Issue: Database Locked

```bash
# Delete and recreate database
Remove-Item -Recurse -Force data
npm run setup
```

### Issue: Module Not Found

```bash
# Reinstall dependencies
npm install
cd frontend
npm install
```

## Verification

### Test Backend

```bash
# Check API health
curl http://localhost:3000/api/health

# View stats
curl http://localhost:3000/api/stats

# List watched folders
curl http://localhost:3000/api/folders
```

### Test Frontend

1. Open http://localhost:5173
2. Navigate to Dashboard - should see stats
3. Go to Settings - should see watched folders
4. Check Rules - should see sample rules

### Test File Organization

1. Ensure backend is running
2. Drop a PDF file in your Downloads folder
3. Check console output for classification
4. Verify file was moved to Documents/PDFs (if rule is active)
5. Check History page for the action

## Production Build

### Backend

```bash
npm run build
npm start
```

### Frontend

```bash
cd frontend
npm run build
# Serve the dist folder with a static server
```

## Uninstall

```bash
# Remove dependencies
Remove-Item -Recurse -Force node_modules
Remove-Item -Recurse -Force frontend/node_modules

# Remove database
Remove-Item -Recurse -Force data

# Remove environment file
Remove-Item .env
```

## Getting Help

- Check [README.md](file:///c:/File-organizer/README.md) for features
- See [QUICKSTART.md](file:///c:/File-organizer/QUICKSTART.md) for usage
- Review [walkthrough.md](file:///C:/Users/abhij/.gemini/antigravity/brain/76853444-f1c8-47be-802a-e836405ceddd/walkthrough.md) for implementation details

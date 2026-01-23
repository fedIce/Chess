# Chess Engine - Quick Setup Guide (Windows)

**Problem**: CMake not found when trying to build

**Solution**: Follow these steps to get everything working

---

## Step 1: Install CMake (Choose One Method)

### Method A: Download Installer (Fastest - 5 minutes)

1. **Download**: https://cmake.org/download/
   - Get: **Windows x64 Installer** (cmake-3.28.x-windows-x86_64.msi)

2. **Install**:
   - Run the .msi file
   - ⚠️ **IMPORTANT**: Check ✅ **"Add CMake to system PATH for all users"**
   - Click Next → Install

3. **Restart Terminal**:
   - Close ALL Command Prompt windows
   - Open NEW Command Prompt
   - Test: `cmake --version`
   - ✅ Should show: `cmake version 3.28.x`

### Method B: Install via Visual Studio

1. Open **Visual Studio Installer** (if you have VS 2022)
2. Click **Modify**
3. Go to **Individual components** tab
4. Search for "cmake"
5. Check: ✅ **C++ CMake tools for Windows**
6. Click **Modify** and install

Then use **Developer Command Prompt for VS 2022** to build.

---

## Step 2: Install Visual Studio 2022 (If Not Installed)

**Required for C++ compilation**

1. **Download**: https://visualstudio.microsoft.com/downloads/
   - Get: **Visual Studio 2022 Community** (Free)

2. **Install with these workloads**:
   - ✅ **Desktop development with C++**

3. **Individual components** (add these too):
   - ✅ C++ CMake tools for Windows
   - ✅ Windows 10 SDK (latest)

4. **After installation**:
   - Use **Developer Command Prompt for VS 2022** for building
   - This includes CMake and compilers automatically

---

## Step 3: Install vcpkg (C++ Package Manager)

**Needed for Boost, JSON, logging libraries**

Open Command Prompt as Administrator:

```cmd
cd C:\
git clone https://github.com/Microsoft/vcpkg.git
cd vcpkg
bootstrap-vcpkg.bat
vcpkg integrate install
```

---

## Step 4: Install C++ Libraries

```cmd
cd C:\vcpkg

REM Install required libraries (takes 10-20 minutes)
vcpkg install boost-system:x64-windows
vcpkg install boost-asio:x64-windows
vcpkg install nlohmann-json:x64-windows
vcpkg install spdlog:x64-windows
vcpkg install gtest:x64-windows
```

---

## Step 5: Setup Node.js Services

### Install Node.js

1. **Download**: https://nodejs.org/
   - Get: **LTS version** (v20.x)
2. Run installer with default settings

### Setup Auth Service

```cmd
cd D:\chess-auth-service
npm install
npm run migrate
```

### Setup Frontend

```cmd
cd D:\chess-frontend
npm install
```

---

## Step 6: Build Chess Server

### Option A: Using Developer Command Prompt (Recommended)

1. Press **Windows key**
2. Search: **"Developer Command Prompt for VS 2022"**
3. Open it
4. Build:

```cmd
cd D:\chess-engine-server
rebuild.bat
```

### Option B: Using Regular Command Prompt

If CMake was added to PATH:

```cmd
cd D:\chess-engine-server
rebuild.bat
```

---

## Step 7: Run Everything

```cmd
cd D:\
start-all-services.bat
```

This opens 3 windows:
- Auth Service (port 3001)
- Chess Server (port 8080)
- Frontend (port 5173)

---

## Quick Verification Checklist

Run this to check what you have:

```cmd
cd D:\chess-engine-server
check-prerequisites.bat
```

It will tell you what's missing.

---

## Troubleshooting

### "cmake is not recognized"

**Cause**: CMake not in PATH

**Solution 1**: Use Developer Command Prompt for VS 2022

**Solution 2**: Add CMake to PATH manually
1. Find CMake: Usually `C:\Program Files\CMake\bin`
2. Add to PATH:
   - Win + X → System → Advanced system settings
   - Environment Variables → System Variables → Path → Edit → New
   - Add: `C:\Program Files\CMake\bin`
   - OK → Restart terminal

### "cl.exe not found" or "MSVC not found"

**Solution**: Use **Developer Command Prompt for VS 2022**
- This sets up all compiler paths automatically

### "Boost not found"

**Solution**: Install via vcpkg
```cmd
cd C:\vcpkg
vcpkg install boost-system:x64-windows boost-asio:x64-windows
```

### Build works but auth service not running

```cmd
cd D:\chess-auth-service
npm run dev
```

---

## Minimum Requirements Summary

### Required
- ✅ Windows 10/11
- ✅ Visual Studio 2022 (with Desktop C++ development)
- ✅ CMake 3.20+ (included with VS or standalone)
- ✅ vcpkg (for C++ libraries)
- ✅ Node.js 16+ (for auth service and frontend)

### Disk Space
- Visual Studio: ~7 GB
- vcpkg + libraries: ~2 GB
- Node modules: ~500 MB
- **Total**: ~10 GB

### Time to Setup
- Visual Studio: 30-60 minutes
- vcpkg libraries: 10-20 minutes
- Node packages: 5 minutes
- **Total**: 45-90 minutes (first time only)

---

## After Setup Complete

Once everything is installed:

```cmd
REM Check prerequisites
cd D:\chess-engine-server
check-prerequisites.bat

REM Build server
rebuild.bat

REM Run everything
cd D:\
start-all-services.bat

REM Open browser
start http://localhost:5173
```

---

## One-Time Setup Script (All-in-One)

Save this as `setup-windows.bat`:

```cmd
@echo off
echo Installing prerequisites...

REM Install Chocolatey (if not installed)
powershell -NoProfile -ExecutionPolicy Bypass -Command "iex ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1'))"

REM Install CMake, Git, Node.js
choco install cmake git nodejs -y

REM Setup vcpkg
cd C:\
git clone https://github.com/Microsoft/vcpkg.git
cd vcpkg
call bootstrap-vcpkg.bat
vcpkg integrate install

REM Install C++ libraries
vcpkg install boost-system:x64-windows boost-asio:x64-windows nlohmann-json:x64-windows spdlog:x64-windows

REM Setup Node services
cd D:\chess-auth-service
call npm install
call npm run migrate

cd D:\chess-frontend
call npm install

echo.
echo Setup complete! Now build the server:
echo   cd D:\chess-engine-server
echo   rebuild.bat
pause
```

---

## Support

For more help:
- **CMake Installation**: See `D:\install-cmake.md`
- **Windows Build Guide**: See `D:\chess-engine-server\WINDOWS_BUILD_GUIDE.md`
- **Prerequisites Check**: Run `check-prerequisites.bat`

---

**TL;DR - Fastest Path**:

1. Download and install CMake: https://cmake.org/download/ (Check "Add to PATH")
2. Download and install Visual Studio 2022: https://visualstudio.microsoft.com/
3. Open **Developer Command Prompt for VS 2022**
4. `cd D:\chess-engine-server`
5. `rebuild.bat`

Done! 🎉

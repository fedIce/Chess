# Installing CMake on Windows

## Method 1: Download CMake Installer (Easiest)

1. **Download CMake**:
   - Visit: https://cmake.org/download/
   - Download: **Windows x64 Installer** (cmake-3.28.x-windows-x86_64.msi)

2. **Run Installer**:
   - Double-click the .msi file
   - **IMPORTANT**: Check "Add CMake to system PATH for all users"
   - Complete installation

3. **Verify Installation**:
   Open new Command Prompt:
   ```cmd
   cmake --version
   ```
   Should show: `cmake version 3.28.x`

4. **Restart Terminal**:
   Close and reopen your Command Prompt, then try again:
   ```cmd
   cd D:\chess-engine-server
   rebuild.bat
   ```

---

## Method 2: Install via Visual Studio

1. Open **Visual Studio Installer**
2. Click **Modify** on Visual Studio 2022
3. Go to **Individual components**
4. Search and check:
   - ✅ C++ CMake tools for Windows
5. Click **Modify**

After installation, use **Developer Command Prompt for VS 2022** to build.

---

## Method 3: Install via Chocolatey

If you have Chocolatey package manager:

```cmd
choco install cmake --installargs 'ADD_CMAKE_TO_PATH=System'
```

---

## Method 4: Install via winget

If you have Windows 10/11 with winget:

```cmd
winget install Kitware.CMake
```

---

## After Installing CMake

### Option A: Add to PATH Manually

If CMake installed but not in PATH:

1. Find CMake installation (usually `C:\Program Files\CMake\bin`)
2. Add to PATH:
   - Press `Win + X`, select **System**
   - Click **Advanced system settings**
   - Click **Environment Variables**
   - Under **System variables**, find **Path**
   - Click **Edit**
   - Click **New**
   - Add: `C:\Program Files\CMake\bin`
   - Click **OK** on all dialogs
3. **Restart Command Prompt**
4. Test: `cmake --version`

### Option B: Use Visual Studio Developer Command Prompt

If CMake is installed via Visual Studio:

1. Press **Windows key**
2. Search: **Developer Command Prompt for VS 2022**
3. Run it
4. Navigate and build:
   ```cmd
   cd D:\chess-engine-server
   rebuild.bat
   ```

---

## Quick Test After Installation

```cmd
REM Open NEW Command Prompt (important!)
cmake --version
REM Should show: cmake version 3.28.x

REM If working, build the server
cd D:\chess-engine-server
rebuild.bat
```

---

## Still Not Working?

### Check if CMake is installed:

```cmd
where cmake
```

If it shows a path, CMake is installed but your current terminal doesn't have the updated PATH.

**Solution**: Close ALL Command Prompt windows and open a new one.

### If nothing works:

Use the Visual Studio Developer Command Prompt:
1. Press Windows key
2. Type: "developer command"
3. Open: **Developer Command Prompt for VS 2022**
4. Run build commands there

---

## Recommended Installation

**For easiest setup:**
1. Download CMake installer from cmake.org
2. Check "Add to PATH" during installation
3. Restart Command Prompt
4. Build!

---

## After CMake is Working

Once `cmake --version` works:

```cmd
cd D:\chess-engine-server
rebuild.bat
```

This will build the chess server successfully!

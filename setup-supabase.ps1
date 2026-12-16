# Janta Accessories - Supabase Database Setup Script
# Run this script in PowerShell on your Windows machine
# Right-click PowerShell and select "Run as Administrator"

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Janta Accessories - Supabase Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Step 1: Check Node.js and npm
Write-Host "`n[1/9] Checking Node.js and npm..." -ForegroundColor Yellow
$nodeExists = Get-Command node -ErrorAction SilentlyContinue
$npmExists = Get-Command npm -ErrorAction SilentlyContinue

if (-not $nodeExists) {
    Write-Host "ERROR: Node.js is not installed. Please install from https://nodejs.org" -ForegroundColor Red
    exit 1
}
if (-not $npmExists) {
    Write-Host "ERROR: npm is not installed." -ForegroundColor Red
    exit 1
}

Write-Host "Node.js version: $(node --version)" -ForegroundColor Green
Write-Host "npm version: $(npm --version)" -ForegroundColor Green

# Step 2: Check Supabase CLI
Write-Host "`n[2/9] Checking Supabase CLI..." -ForegroundColor Yellow
$supabaseExists = Get-Command supabase -ErrorAction SilentlyContinue

if (-not $supabaseExists) {
    Write-Host "Supabase CLI not found. Installing via npm..." -ForegroundColor Yellow
    try {
        npm install -g supabase
        Write-Host "Supabase CLI installed successfully." -ForegroundColor Green
    } catch {
        Write-Host "ERROR: Failed to install Supabase CLI automatically." -ForegroundColor Red
        Write-Host "Please install manually: https://supabase.com/docs/guides/cli" -ForegroundColor Yellow
        Write-Host "Windows: choco install supabase OR scoop install supabase OR download from GitHub releases" -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "Supabase CLI version: $(supabase --version)" -ForegroundColor Green
}

# Step 3: Verify we're in the project directory
Write-Host "`n[3/9] Verifying project directory..." -ForegroundColor Yellow
$projectRoot = Get-Location
if (-not (Test-Path "$projectRoot/package.json")) {
    Write-Host "ERROR: package.json not found. Run this script from the project root." -ForegroundColor Red
    exit 1
}
Write-Host "Project root: $projectRoot" -ForegroundColor Green

# Step 4: Check .env file
Write-Host "`n[4/9] Checking environment variables..." -ForegroundColor Yellow
$envPath = "$projectRoot\.env"
if (-not (Test-Path $envPath)) {
    Write-Host "WARNING: .env file not found. Creating from .env.example..." -ForegroundColor Yellow
    if (Test-Path "$projectRoot\.env.example") {
        Copy-Item "$projectRoot\.env.example" $envPath
        Write-Host "Created .env from .env.example. You MUST update it with your real Supabase credentials." -ForegroundColor Yellow
    } else {
        Write-Host "ERROR: .env.example not found either." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host ".env file exists." -ForegroundColor Green
}

# Step 5: Supabase Login
Write-Host "`n[5/9] Supabase Authentication..." -ForegroundColor Yellow
$authStatus = supabase status 2>&1 | Out-String
if ($authStatus -match "Logged in|logged in") {
    Write-Host "Already logged in to Supabase CLI." -ForegroundColor Green
} else {
    Write-Host "You need to log in to Supabase CLI." -ForegroundColor Yellow
    Write-Host "Running: supabase login" -ForegroundColor Yellow
    supabase login
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Supabase login failed." -ForegroundColor Red
        exit 1
    }
    Write-Host "Supabase login successful." -ForegroundColor Green
}

# Step 6: Link Project
Write-Host "`n[6/9] Linking Supabase Project..." -ForegroundColor Yellow
$linkStatus = supabase projects list 2>&1 | Out-String
if ($linkStatus -match "No projects|not found") {
    Write-Host "No projects found. Please create a project at https://app.supabase.com first." -ForegroundColor Red
    exit 1
}

Write-Host "Available projects:" -ForegroundColor Yellow
supabase projects list

Write-Host "`nPlease enter your Supabase Project Reference (e.g., abcdefghijklmnop):" -ForegroundColor Cyan
$projectRef = Read-Host "Project Reference"

if (-not $projectRef) {
    Write-Host "ERROR: Project reference is required." -ForegroundColor Red
    exit 1
}

Write-Host "Linking to project: $projectRef..." -ForegroundColor Yellow
supabase link --project-ref $projectRef
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Failed to link to Supabase project." -ForegroundColor Red
    exit 1
}
Write-Host "Project linked successfully." -ForegroundColor Green

# Step 7: Verify Migration Files
Write-Host "`n[7/9] Verifying Migration Files..." -ForegroundColor Yellow
$migrationDir = "$projectRoot\supabase\migrations"
if (-not (Test-Path $migrationDir)) {
    Write-Host "ERROR: Migration directory not found at $migrationDir" -ForegroundColor Red
    exit 1
}

$migrations = @(
    "001_initial_schema.sql",
    "002_storage_bucket.sql",
    "003_seed_janta_accessories.sql"
)

foreach ($migration in $migrations) {
    $migrationPath = "$migrationDir\$migration"
    if (Test-Path $migrationPath) {
        Write-Host "Found: $migration" -ForegroundColor Green
    } else {
        Write-Host "WARNING: Missing migration: $migration" -ForegroundColor Yellow
    }
}

# Step 8: Apply Migrations
Write-Host "`n[8/9] Applying Database Migrations..." -ForegroundColor Yellow
Write-Host "This will create tables, RLS policies, and seed data in your Supabase project." -ForegroundColor Yellow

foreach ($migration in $migrations) {
    $migrationPath = "$migrationDir\$migration"
    if (Test-Path $migrationPath) {
        Write-Host "Applying: $migration..." -ForegroundColor Yellow
        supabase db push --file $migrationPath
        if ($LASTEXITCODE -ne 0) {
            Write-Host "ERROR: Failed to apply migration $migration" -ForegroundColor Red
            exit 1
        }
        Write-Host "Applied: $migration" -ForegroundColor Green
    }
}

# Step 9: Verify Database
Write-Host "`n[9/9] Verifying Database Setup..." -ForegroundColor Yellow
supabase status
if ($LASTEXITCODE -ne 0) {
    Write-Host "WARNING: Could not verify Supabase status." -ForegroundColor Yellow
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Create your admin user in Supabase Dashboard -> Authentication -> Users"
Write-Host "2. Insert your admin user into public.admin_users table via SQL Editor:"
Write-Host "   INSERT INTO public.admin_users (user_id, email) VALUES ('YOUR_USER_ID', 'your-email');"
Write-Host "3. Update .env with your Supabase credentials if not already done"
Write-Host "4. Run 'npm run dev' to start the development server"
Write-Host "5. Run 'npm run build' for production build"
Write-Host "`n========================================" -ForegroundColor Cyan
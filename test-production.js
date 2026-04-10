#!/usr/bin/env node

/**
 * CollabX Production Readiness Test
 */

const fs = require("fs");
const path = require("path");

console.log("🚀 CollabX Production Readiness Test");
console.log("=====================================\n");

// Test 1: Frontend Build Check
console.log("1. Checking if frontend build exists...");
try {
  const distPath = path.join(__dirname, "frontend", "dist", "index.html");
  if (fs.existsSync(distPath)) {
    console.log("✅ Frontend build exists\n");
  } else {
    console.log(
      "❌ Frontend build not found. Run: cd frontend && npm run build\n",
    );
  }
} catch (error) {
  console.log("❌ Error checking frontend build\n");
}

// Test 2: Environment Variables Check
console.log("2. Checking Environment Configuration...");
try {
  const envPath = path.join(__dirname, "backend", ".env");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");
    const hasDbUrl = envContent.includes("DATABASE_URL=");
    const hasJwtSecret = envContent.includes("JWT_SECRET=");
    const hasJwtRefresh = envContent.includes("JWT_REFRESH_SECRET=");

    if (hasDbUrl && hasJwtSecret && hasJwtRefresh) {
      console.log("✅ Environment variables are configured\n");
    } else {
      console.log("⚠️  Some environment variables may be missing\n");
    }
  } else {
    console.log("❌ .env file not found in backend directory\n");
  }
} catch (error) {
  console.log("❌ Error checking environment configuration\n");
}

// Test 3: Dependencies Check
console.log("3. Checking Dependencies...");
try {
  const backendPackage = path.join(__dirname, "backend", "package.json");
  const frontendPackage = path.join(__dirname, "frontend", "package.json");

  if (fs.existsSync(backendPackage) && fs.existsSync(frontendPackage)) {
    console.log("✅ Package.json files exist\n");
  } else {
    console.log("❌ Package.json files missing\n");
  }

  const backendLock = path.join(__dirname, "backend", "package-lock.json");
  const frontendLock = path.join(__dirname, "frontend", "package-lock.json");

  if (fs.existsSync(backendLock) && fs.existsSync(frontendLock)) {
    console.log("✅ Dependencies are installed (package-lock.json found)\n");
  } else {
    console.log(
      "⚠️  Dependencies may not be installed. Run: npm install in both directories\n",
    );
  }
} catch (error) {
  console.log("❌ Error checking dependencies\n");
}

console.log("🎯 Production Deployment Steps:");
console.log("1. Set up PostgreSQL database (production)");
console.log("2. Update DATABASE_URL in backend/.env with production database");
console.log("3. Set up Redis (optional but recommended)");
console.log("4. Generate secure JWT secrets for production");
console.log("5. Deploy backend to Node.js hosting (Railway, Render, etc.)");
console.log("6. Deploy frontend to static hosting (Vercel, Netlify, etc.)");
console.log("7. Set up SSL/HTTPS certificates");
console.log("8. Test user registration and real-time messaging");
console.log(
  "\n📖 See PRODUCTION_SETUP.md and DEPLOYMENT.md for detailed instructions\n",
);

# RestoServe Deployment & Setup Guide

This guide provides step-by-step instructions for running RestoServe locally and deploying it to cloud platforms including **Vercel**, **Render**, **Docker**, and **Google Cloud Run**.

---

## 🚀 Quick Local Development Setup

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### 2. Installation
Clone the repository and install all dependencies:
```bash
# Clone repository
git clone <your-repository-url>
cd restoserve

# Install dependencies
npm install
```

### 3. Environment Variables Setup
Create a `.env` file in the root directory based on `.env.example`:
```bash
cp .env.example .env
```

Configure your `.env` variables:
```env
# Optional: Set port (Defaults to 3000)
PORT=3000

# Server-side Gemini API key for AI Pairing Recommendations
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Running the App Locally
Start the development server with hot-reloading:
```bash
npm run dev
```
Open your browser and navigate to: **`http://localhost:3000`**

---

## ⚡ Deployment to Vercel (Recommended)

Vercel provides native zero-configuration hosting for Vite React applications with automatic serverless function support for the Express backend.

### Option A: Deploy via Vercel Dashboard (GitHub)

1. **Push Code to GitHub**:
   ```bash
   git add .
   git commit -m "Configure RestoServe for Vercel deployment"
   git push origin main
   ```

2. **Import Project into Vercel**:
   - Go to [Vercel Dashboard](https://vercel.com/new).
   - Select your GitHub repository and click **Import**.

3. **Configure Project Settings**:
   - **Framework Preset**: Vite
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

4. **Add Environment Variables**:
   In the Vercel project deployment settings, add:
   - Key: `GEMINI_API_KEY`
   - Value: `your_gemini_api_key`

5. **Deploy**:
   - Click **Deploy**. Vercel will build the frontend into `dist` and host the serverless API routes under `/api/*` defined in `api/index.ts` and `vercel.json`.

---

### Option B: Deploy via Vercel CLI

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Login and Deploy**:
   ```bash
   vercel login
   vercel
   ```

3. **Set Production Environment Variable**:
   ```bash
   vercel env add GEMINI_API_KEY
   ```

4. **Deploy to Production**:
   ```bash
   vercel --prod
   ```

---

## 🐳 Docker Deployment

To run RestoServe in a Docker container or deploy to Cloud Run/Render/AWS ECS:

### 1. Build Docker Image
```bash
docker build -t restoserve:latest .
```

### 2. Run Docker Container
```bash
docker run -d \
  -p 3000:3000 \
  -e GEMINI_API_KEY="your_gemini_api_key" \
  --name restoserve \
  restoserve:latest
```
Access the application at `http://localhost:3000`.

---

## ☁️ Deploy to Render / Railway / Heroku

### Render Deployment
1. Connect your GitHub repository to [Render](https://render.com/).
2. Create a new **Web Service**.
3. Set the following options:
   - **Runtime**: Node
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
4. Add Environment Variable:
   - `GEMINI_API_KEY` = `your_gemini_api_key_here`
5. Click **Create Web Service**.

---

## 📋 Production Verification Checklist
- [x] Build verifies cleanly with `npm run build`
- [x] Environment variable `GEMINI_API_KEY` is configured on deployment platform
- [x] `vercel.json` and `api/index.ts` serverless handler included
- [x] SPA client routing fallback to `/index.html` configured

# Deployment Guide for AI-Enabled Blog Application

This guide provides step-by-step instructions for deploying the AI-enabled full-stack blog application to production.

## 🚀 Deployment Options

### Option 1: Full Stack Deployment (Recommended)
- **Frontend**: Vercel/Netlify
- **Backend**: Railway/Heroku/DigitalOcean
- **Database**: MongoDB Atlas
- **Images**: ImageKit CDN
- **Auth**: Firebase

### Option 2: Containerized Deployment
- **Platform**: Docker + AWS/GCP/Azure
- **Orchestration**: Kubernetes (optional)
- **Database**: MongoDB Atlas or self-hosted

### Option 3: Serverless Deployment
- **Frontend**: Vercel/Netlify
- **Backend**: Vercel Functions/Netlify Functions
- **Database**: MongoDB Atlas
- **Images**: ImageKit CDN

## 📋 Pre-Deployment Checklist

### Environment Setup
- [ ] MongoDB Atlas cluster created
- [ ] Firebase project configured for production
- [ ] ImageKit account set up
- [ ] Google Gemini API key obtained
- [ ] Domain name purchased (optional)
- [ ] SSL certificates ready

### Code Preparation
- [ ] All tests passing
- [ ] Environment variables documented
- [ ] Build process verified
- [ ] Security audit completed
- [ ] Performance optimization done

## 🗄️ Database Setup (MongoDB Atlas)

### 1. Create MongoDB Atlas Cluster
```bash
# Visit https://cloud.mongodb.com/
# 1. Create account/login
# 2. Create new cluster
# 3. Choose region closest to your users
# 4. Select M0 (free tier) or appropriate size
```

### 2. Configure Database Access
```bash
# 1. Database Access → Add New Database User
# Username: your-app-user
# Password: generate-strong-password
# Role: readWriteAnyDatabase

# 2. Network Access → Add IP Address
# Add: 0.0.0.0/0 (allow from anywhere)
# Or specific IPs for better security
```

### 3. Get Connection String
```bash
# 1. Clusters → Connect → Connect your application
# 2. Copy connection string
# Format: mongodb+srv://username:password@cluster.mongodb.net/database-name
```

## 🔥 Firebase Production Setup

### 1. Create Production Firebase Project
```bash
# 1. Visit https://console.firebase.google.com/
# 2. Create new project or use existing
# 3. Enable Authentication
# 4. Configure sign-in methods (Email/Password, Google)
# 5. Set up authorized domains
```

### 2. Generate Service Account Key
```bash
# 1. Project Settings → Service Accounts
# 2. Generate new private key
# 3. Download JSON file
# 4. Extract required fields for environment variables
```

### 3. Configure Authorized Domains
```bash
# Authentication → Settings → Authorized domains
# Add your production domain(s)
```

## 🖼️ ImageKit Production Setup

### 1. Configure ImageKit
```bash
# 1. Visit https://imagekit.io/
# 2. Create account or login
# 3. Get API keys from Developer section
# 4. Configure URL endpoint
# 5. Set up transformation presets
```

### 2. Update CORS Settings
```bash
# ImageKit Dashboard → Settings → CORS
# Add your production domain
```

## 🌐 Backend Deployment

### Option A: Railway Deployment

#### 1. Prepare for Railway
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login
```

#### 2. Deploy Backend
```bash
# In your project root
railway init

# Deploy backend
cd backend
railway up
```

#### 3. Configure Environment Variables
```bash
# Railway Dashboard → Your Project → Variables
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/ai-blog-app
NODE_ENV=production
JWT_SECRET=your-super-secret-production-jwt-key
GEMINI_API_KEY=your-gemini-api-key
IMAGEKIT_PUBLIC_KEY=your-imagekit-public-key
IMAGEKIT_PRIVATE_KEY=your-imagekit-private-key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your-imagekit-id
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=your-firebase-client-email
FIREBASE_PRIVATE_KEY=your-firebase-private-key
CORS_ORIGIN=https://your-frontend-domain.com
PORT=5000
```

### Option B: Heroku Deployment

#### 1. Prepare for Heroku
```bash
# Install Heroku CLI
# Visit: https://devcenter.heroku.com/articles/heroku-cli

# Login to Heroku
heroku login
```

#### 2. Create Heroku App
```bash
# Create new app
heroku create your-blog-api

# Add MongoDB addon (optional)
heroku addons:create mongolab:sandbox
```

#### 3. Configure Environment Variables
```bash
heroku config:set MONGODB_URI=your-mongodb-connection-string
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-jwt-secret
heroku config:set GEMINI_API_KEY=your-gemini-api-key
heroku config:set IMAGEKIT_PUBLIC_KEY=your-imagekit-public-key
heroku config:set IMAGEKIT_PRIVATE_KEY=your-imagekit-private-key
heroku config:set IMAGEKIT_URL_ENDPOINT=your-imagekit-endpoint
heroku config:set FIREBASE_PROJECT_ID=your-firebase-project-id
heroku config:set FIREBASE_CLIENT_EMAIL=your-firebase-client-email
heroku config:set FIREBASE_PRIVATE_KEY=your-firebase-private-key
heroku config:set CORS_ORIGIN=https://your-frontend-domain.com
```

#### 4. Deploy to Heroku
```bash
# Add Heroku remote
heroku git:remote -a your-blog-api

# Deploy
git subtree push --prefix backend heroku main
```

### Option C: DigitalOcean App Platform

#### 1. Create App
```bash
# 1. Visit DigitalOcean App Platform
# 2. Create new app
# 3. Connect GitHub repository
# 4. Select backend folder
```

#### 2. Configure Build Settings
```yaml
# .do/app.yaml
name: ai-blog-backend
services:
- name: api
  source_dir: backend
  github:
    repo: your-username/your-repo
    branch: main
  run_command: npm start
  environment_slug: node-js
  instance_count: 1
  instance_size_slug: basic-xxs
  envs:
  - key: NODE_ENV
    value: production
  - key: MONGODB_URI
    value: your-mongodb-uri
  # Add other environment variables
```

## 🎨 Frontend Deployment

### Option A: Vercel Deployment (Recommended)

#### 1. Prepare for Vercel
```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login
```

#### 2. Configure Build Settings
```json
// vercel.json
{
  "version": 2,
  "builds": [
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "build"
      }
    }
  ],
  "routes": [
    {
      "src": "/static/(.*)",
      "dest": "/static/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

#### 3. Deploy Frontend
```bash
# In frontend directory
cd frontend
vercel

# Follow prompts and configure:
# - Project name
# - Build command: npm run build
# - Output directory: build
```

#### 4. Configure Environment Variables
```bash
# Vercel Dashboard → Project → Settings → Environment Variables
REACT_APP_API_URL=https://your-backend-domain.com/api
REACT_APP_IMAGEKIT_PUBLIC_KEY=your-imagekit-public-key
REACT_APP_IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your-imagekit-id
```

### Option B: Netlify Deployment

#### 1. Build Configuration
```toml
# netlify.toml
[build]
  base = "frontend/"
  publish = "build/"
  command = "npm run build"

[build.environment]
  REACT_APP_API_URL = "https://your-backend-domain.com/api"
  REACT_APP_IMAGEKIT_PUBLIC_KEY = "your-imagekit-public-key"
  REACT_APP_IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/your-imagekit-id"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

#### 2. Deploy to Netlify
```bash
# Option 1: Drag and drop build folder
npm run build
# Upload build folder to Netlify

# Option 2: Git integration
# Connect GitHub repository in Netlify dashboard
```

## 🐳 Docker Deployment

### 1. Backend Dockerfile
```dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

### 2. Frontend Dockerfile
```dockerfile
# frontend/Dockerfile
FROM node:18-alpine as build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### 3. Docker Compose
```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - JWT_SECRET=${JWT_SECRET}
      # Add other environment variables
    depends_on:
      - mongodb

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

  mongodb:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

volumes:
  mongodb_data:
```

### 4. Deploy with Docker
```bash
# Build and run
docker-compose up -d

# Or deploy to cloud platforms
# AWS ECS, Google Cloud Run, Azure Container Instances
```

## 🔒 Security Configuration

### 1. Environment Variables Security
```bash
# Never commit .env files
# Use platform-specific secret management
# Rotate keys regularly
# Use different keys for different environments
```

### 2. CORS Configuration
```javascript
// backend/server.js
app.use(cors({
  origin: [
    'https://your-domain.com',
    'https://www.your-domain.com'
  ],
  credentials: true
}));
```

### 3. Rate Limiting
```javascript
// backend/server.js
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use(limiter);
```

### 4. Security Headers
```javascript
// backend/server.js
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));
```

## 📊 Monitoring and Logging

### 1. Application Monitoring
```bash
# Options:
# - New Relic
# - DataDog
# - Sentry for error tracking
# - LogRocket for frontend monitoring
```

### 2. Server Monitoring
```bash
# Options:
# - Uptime Robot
# - Pingdom
# - StatusCake
```

### 3. Database Monitoring
```bash
# MongoDB Atlas provides built-in monitoring
# Set up alerts for:
# - High CPU usage
# - Memory usage
# - Connection count
# - Slow queries
```

## 🚀 Performance Optimization

### 1. Frontend Optimization
```bash
# Build optimization
npm run build

# Analyze bundle size
npm install -g webpack-bundle-analyzer
npx webpack-bundle-analyzer build/static/js/*.js
```

### 2. Backend Optimization
```javascript
// Enable compression
const compression = require('compression');
app.use(compression());

// Database indexing
// Add indexes for frequently queried fields
```

### 3. CDN Setup
```bash
# Use CDN for static assets
# CloudFlare, AWS CloudFront, or similar
# Configure caching headers
```

## 🔄 CI/CD Pipeline

### 1. GitHub Actions
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Railway
        run: |
          # Railway deployment commands

  deploy-frontend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Vercel
        run: |
          # Vercel deployment commands
```

## 📝 Post-Deployment Tasks

### 1. DNS Configuration
```bash
# Configure DNS records
# A record: your-domain.com → server-ip
# CNAME: www.your-domain.com → your-domain.com
```

### 2. SSL Certificate
```bash
# Most platforms provide automatic SSL
# Verify HTTPS is working
# Set up HTTP to HTTPS redirect
```

### 3. Database Backup
```bash
# Set up automated backups
# MongoDB Atlas provides automatic backups
# Test restore procedures
```

### 4. Monitoring Setup
```bash
# Set up uptime monitoring
# Configure error alerts
# Set up performance monitoring
```

## 🐛 Troubleshooting

### Common Issues

#### Build Failures
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Check Node.js version compatibility
node --version
```

#### Environment Variable Issues
```bash
# Verify all required variables are set
# Check for typos in variable names
# Ensure proper escaping of special characters
```

#### CORS Errors
```bash
# Verify CORS_ORIGIN matches frontend domain
# Check protocol (http vs https)
# Ensure no trailing slashes
```

#### Database Connection Issues
```bash
# Verify MongoDB URI format
# Check network access settings
# Verify credentials
```

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] Database setup complete
- [ ] Third-party services configured
- [ ] Security review completed

### Deployment
- [ ] Backend deployed successfully
- [ ] Frontend deployed successfully
- [ ] Database connected
- [ ] Environment variables set
- [ ] SSL certificate active

### Post-Deployment
- [ ] Application accessible
- [ ] All features working
- [ ] Authentication functional
- [ ] AI features operational
- [ ] Image uploads working
- [ ] Admin panel accessible
- [ ] Performance acceptable
- [ ] Monitoring configured
- [ ] Backups scheduled

## 🎯 Production URLs

After successful deployment, update these URLs:

```bash
# Frontend: https://your-blog-app.vercel.app
# Backend: https://your-blog-api.railway.app
# Admin: https://your-blog-app.vercel.app/admin
```

## 📞 Support

For deployment issues:
1. Check platform-specific documentation
2. Review error logs
3. Verify environment configuration
4. Test locally first
5. Contact platform support if needed

---

🎉 **Congratulations!** Your AI-enabled blog application is now live in production!
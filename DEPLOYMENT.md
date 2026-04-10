# CollabX Deployment Guide

## Overview

CollabX is a real-time collaboration platform with AI-powered features. This guide covers deployment to production.

## Prerequisites

### System Requirements

- Node.js 18+ and npm
- PostgreSQL 13+
- Redis 6+
- OpenAI API key (optional, for AI features)

### Environment Setup

Create `.env` files in both backend and frontend directories:

#### Backend (.env)

```env
NODE_ENV=production
PORT=5000
DATABASE_URL="postgresql://username:password@localhost:5432/collabx_prod"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-super-secret-jwt-key-here"
JWT_REFRESH_SECRET="your-refresh-token-secret"
OPENAI_API_KEY="your-openai-api-key"  # Optional
CORS_ORIGIN="https://yourdomain.com"
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100
```

#### Frontend (.env.production)

```env
VITE_API_URL=https://your-api-domain.com
VITE_SOCKET_URL=https://your-api-domain.com
```

## Database Setup

### Option 1: Neon (Recommended - Serverless PostgreSQL)

**Why Neon?**

- ✅ **Free tier**: 512MB storage, no credit card required
- ✅ **Serverless**: Auto-scaling, no server management
- ✅ **PostgreSQL compatible**: Works with Prisma perfectly
- ✅ **Global**: Low-latency connections worldwide

**Setup Steps:**

1. Go to [neon.tech](https://neon.tech) and create account
2. Create new project: `collabx-prod`
3. Go to **Dashboard** → **Connection Details**
4. Copy the **Connection string** (includes SSL by default)
5. Use this as your `DATABASE_URL`

**Example Connection String:**

```
postgresql://username:password@ep-cool-darkness-123456.us-east-1.aws.neon.tech/neondb?sslmode=require
```

### Option 2: Supabase

**Setup Steps:**

1. Go to [supabase.com](https://supabase.com) and create account
2. Create new project: `collabx-prod`
3. Go to **Settings** → **Database** → **Connection string**
4. Copy the **URI** with SSL enabled

### Option 3: PlanetScale (MySQL)

**Setup Steps:**

1. Go to [planetscale.com](https://planetscale.com) and create account
2. Create new database: `collabx-prod`
3. Get connection string from dashboard
4. Note: Requires Prisma MySQL configuration

### 2. Run Migrations

```bash
cd backend
npx prisma migrate deploy
npx prisma db seed  # If you have seed data
```

## Backend Deployment

### 1. Install Dependencies

```bash
cd backend
npm ci --only=production
```

### 2. Build Application

```bash
npm run build
```

### 3. Start Production Server

```bash
# Using PM2 (recommended)
npm install -g pm2
pm2 start dist/server.js --name "collabx-backend"

# Or using Node directly
NODE_ENV=production node dist/server.js
```

### 4. Configure Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name your-api-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Frontend Deployment

### 1. Build for Production

```bash
cd frontend
npm ci
npm run build
```

### 2. Serve Static Files

```bash
# Using Nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /path/to/collabx/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Redis Setup

### Install and Configure Redis

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install redis-server
sudo systemctl enable redis-server
sudo systemctl start redis-server

# macOS
brew install redis
brew services start redis

# Windows (using WSL or Docker)
# Use Docker: docker run -d -p 6379:6379 redis:alpine
```

## SSL Configuration

### Using Let's Encrypt

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d your-api-domain.com
```

## Monitoring and Logging

### PM2 Monitoring

```bash
pm2 install pm2-logrotate
pm2 reloadLogs
pm2 monit
```

### Health Checks

The application includes health check endpoints:

- `GET /api/health` - General health check
- `GET /api/health/db` - Database connectivity check
- `GET /api/health/redis` - Redis connectivity check

## Security Considerations

### Environment Variables

- Never commit `.env` files to version control
- Use strong, unique secrets for JWT tokens
- Rotate API keys regularly

### Network Security

- Configure firewall rules to only allow necessary ports
- Use HTTPS in production
- Implement rate limiting (already configured)

### Database Security

- Use strong passwords for database users
- Regularly backup database
- Monitor for unusual activity

## Scaling Considerations

### Horizontal Scaling

- Use Redis for session storage
- Implement load balancer for multiple backend instances
- Consider using a message queue for background jobs

### Database Optimization

- Set up database indexes for frequently queried fields
- Monitor query performance
- Consider read replicas for high-traffic applications

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Ensure all dependencies are installed: `npm ci`
   - Check Node.js version compatibility
   - Verify environment variables are set

2. **Database Connection Issues**
   - Verify DATABASE_URL format
   - Check PostgreSQL service status
   - Ensure database and user exist

3. **Redis Connection Issues**
   - Verify Redis service is running
   - Check REDIS_URL configuration
   - Test connection: `redis-cli ping`

4. **CORS Issues**
   - Verify CORS_ORIGIN matches frontend domain
   - Check for HTTPS vs HTTP mismatches

### Logs

```bash
# PM2 logs
pm2 logs collabx-backend

# Application logs (if using Winston)
tail -f logs/app.log
```

## Backup Strategy

### Database Backup

```bash
# Daily backup script
pg_dump -U collabx_user -h localhost collabx_prod > backup_$(date +%Y%m%d).sql

# Automated with cron
0 2 * * * pg_dump -U collabx_user -h localhost collabx_prod > /backups/backup_$(date +%Y%m%d).sql
```

### File Backup

- Backup environment files securely
- Store SSL certificates safely
- Document infrastructure configuration

## Performance Optimization

### Frontend

- Enable gzip compression in Nginx
- Set appropriate cache headers
- Use CDN for static assets

### Backend

- Enable clustering with PM2: `pm2 start dist/server.js -i max`
- Monitor memory usage
- Optimize database queries

## Maintenance

### Regular Tasks

- Update dependencies monthly
- Monitor error logs
- Review performance metrics
- Test backup restoration

### Updates

```bash
# Update process
pm2 stop collabx-backend
git pull origin main
npm ci
npm run build
npx prisma migrate deploy
pm2 start dist/server.js --name collabx-backend
```

This deployment guide ensures a secure, scalable, and maintainable production setup for CollabX.

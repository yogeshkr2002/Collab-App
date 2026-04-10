# Production Environment Variables

## Required Environment Variables for Production

### Backend (.env)

```env
# Database - Use your production PostgreSQL database
DATABASE_URL="postgresql://username:password@hostname:5432/database?sslmode=require"

# JWT - Generate strong, unique secrets
JWT_SECRET="your-production-jwt-secret-key-here"
JWT_REFRESH_SECRET="your-production-jwt-refresh-secret-key"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Redis - Use your production Redis instance (optional but recommended)
REDIS_URL="redis://your-redis-host:6379"

# Server Configuration
PORT=5000
NODE_ENV="production"
CLIENT_URL="https://your-frontend-domain.com"

# CORS - Allow your frontend domain
CORS_ORIGIN="https://your-frontend-domain.com"

# Rate Limiting
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100

# OpenAI - Optional, for AI features
OPENAI_API_KEY="your-openai-api-key"
```

### Frontend (.env.production)

```env
VITE_API_URL=https://your-api-domain.com
VITE_SOCKET_URL=https://your-api-domain.com
```

## Production Deployment Checklist

### 1. Database Setup

**Recommended: Neon PostgreSQL (Free & Serverless)**

- [ ] Go to [neon.tech](https://neon.tech) and create account
- [ ] Create new project: `collabx-prod`
- [ ] Copy connection string from Dashboard
- [ ] Update `DATABASE_URL` in backend environment variables
- [ ] Run database migrations: `npx prisma migrate deploy`

**Alternative Options:**

- [ ] Supabase (PostgreSQL with built-in features)
- [ ] PlanetScale (MySQL-compatible)
- [ ] Railway PostgreSQL (if using Railway hosting)

### 2. Redis Setup (Optional but Recommended)

- [ ] Set up Redis instance (Redis Cloud, AWS ElastiCache, etc.)
- [ ] Configure REDIS_URL environment variable

### 3. Backend Deployment

- [ ] Set all required environment variables
- [ ] Install dependencies: `npm ci --only=production`
- [ ] Build application (if needed)
- [ ] Start server: `npm start` or use PM2

### 4. Frontend Deployment

- [ ] Build for production: `npm run build`
- [ ] Deploy `dist/` folder to static hosting (Netlify, Vercel, etc.)
- [ ] Configure environment variables

### 5. SSL/HTTPS

- [ ] Enable HTTPS with SSL certificate
- [ ] Update CORS_ORIGIN and CLIENT_URL to use HTTPS

### 6. Monitoring

- [ ] Set up error logging
- [ ] Configure health checks
- [ ] Set up monitoring alerts

## Cloud Deployment Options

### Backend

- **Railway**: Simple Node.js deployment
- **Render**: Free tier available
- **Heroku**: Traditional option
- **AWS EC2**: Full control
- **DigitalOcean App Platform**: Managed deployment

### Database

- **Supabase**: PostgreSQL with built-in features
- **PlanetScale**: MySQL-compatible
- **AWS RDS**: Managed PostgreSQL
- **Google Cloud SQL**: Managed database

### Redis

- **Redis Cloud**: Managed Redis
- **AWS ElastiCache**: Managed Redis
- **Upstash**: Serverless Redis

### Frontend

- **Vercel**: Optimized for React
- **Netlify**: Great for static sites
- **GitHub Pages**: Free option
- **AWS S3 + CloudFront**: Scalable hosting

## Quick Production Test

After deployment, test these endpoints:

- `GET /api/health` - Should return server status
- `POST /api/auth/signup` - Should create user (requires database)
- WebSocket connection to `/socket.io/` - Should connect

## Troubleshooting

### Common Issues

1. **Database Connection Failed**: Check DATABASE_URL format and credentials
2. **Redis Connection Failed**: App will work but caching disabled
3. **CORS Errors**: Verify CLIENT_URL and CORS_ORIGIN match your domains
4. **WebSocket Connection Failed**: Check if server allows WebSocket connections

### Logs to Check

- Server startup logs
- Database connection logs
- WebSocket connection logs
- Error logs in production environment

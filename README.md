# CollabX - Real-Time Collaboration Platform

A modern, AI-powered collaboration platform built with React, Node.js, and Socket.IO. Features real-time messaging, room-based collaboration, and AI-assisted chat analysis.

## 🚀 Features

- **Real-time Messaging**: Instant messaging with Socket.IO
- **Room-based Collaboration**: Create and join collaboration rooms
- **AI-Powered Insights**: Chat summarization and insights (optional)
- **User Authentication**: JWT-based authentication with refresh tokens
- **Rate Limiting**: Built-in rate limiting and security features
- **Responsive Design**: Clean, modern UI that works on all devices
- **Error Handling**: Comprehensive error handling with user-friendly notifications

## 🛠 Tech Stack

### Backend

- **Node.js** with Express.js
- **PostgreSQL** with Prisma ORM
- **Redis** for caching and rate limiting
- **Socket.IO** for real-time communication
- **JWT** for authentication
- **BullMQ** for background job processing
- **OpenAI API** for AI features

### Frontend

- **React** with Vite
- **Socket.IO Client** for real-time updates
- **Axios** for API calls
- **CSS** for styling
- **Context API** for state management

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 13+
- Redis 6+
- OpenAI API key (optional)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd collabx
```

### 2. Environment Setup

#### Backend Configuration

Create `backend/.env`:

```env
NODE_ENV=development
PORT=5000
DATABASE_URL="postgresql://username:password@localhost:5432/collabx_dev"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-development-jwt-secret"
JWT_REFRESH_SECRET="your-development-refresh-secret"
OPENAI_API_KEY="your-openai-api-key"  # Optional
CORS_ORIGIN="http://localhost:5173"
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100
```

#### Frontend Configuration

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Database Setup

```bash
# Install dependencies
cd backend
npm install

# Set up database
npx prisma migrate dev
npx prisma db seed  # Optional: seed with sample data

# Start Redis (if not already running)
redis-server
```

### 4. Start Development Servers

#### Backend

```bash
cd backend
npm run dev
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` to access the application.

## 📦 Current Project State

✅ **Environment files configured** with development defaults  
✅ **Dependencies installed** for both backend and frontend  
✅ **Frontend production build** ready  
✅ **Redis-optional configuration** - app works without Redis  
✅ **Production documentation** available

For production deployment, see [PRODUCTION_SETUP.md](./PRODUCTION_SETUP.md) and [DEPLOYMENT.md](./DEPLOYMENT.md)

## 📁 Project Structure

```
collabx/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utilities and helpers
│   │   ├── config/         # Configuration files
│   │   └── server.js       # Main server file
│   ├── prisma/
│   │   └── schema.prisma   # Database schema
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── contexts/      # React contexts
│   │   ├── hooks/         # Custom hooks
│   │   └── App.jsx        # Main app component
│   ├── public/            # Static assets
│   └── package.json
└── DEPLOYMENT.md          # Production deployment guide
```

## 🔧 Available Scripts

### Backend

```bash
npm run dev      # Start development server with hot reload
npm run build    # Build for production
npm start        # Start production server
npm test         # Run tests
```

### Frontend

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
```

## 🧪 Testing

### Backend Tests

```bash
cd backend
npm test
```

### Manual Testing

1. Create a user account
2. Create or join a room
3. Send messages in real-time
4. Test AI features (if enabled)
5. Try error scenarios (invalid tokens, rate limits, etc.)

## 🔒 Security Features

- **JWT Authentication** with refresh tokens
- **Rate Limiting** to prevent abuse
- **Input Validation** and sanitization
- **CORS Protection**
- **Helmet** for security headers
- **bcrypt** for password hashing

## 📊 API Endpoints

### Authentication

- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout

### Rooms

- `GET /api/rooms` - Get all rooms
- `POST /api/rooms` - Create a room
- `GET /api/rooms/:id` - Get room details
- `POST /api/rooms/:id/join` - Join a room

### Messages

- `GET /api/rooms/:id/messages` - Get room messages
- `POST /api/rooms/:id/messages` - Send a message

### AI Features (Optional)

- `POST /api/ai/rooms/:id/summarize` - Summarize chat
- `POST /api/ai/rooms/:id/insights` - Get chat insights

### Health Checks

- `GET /api/health` - General health check
- `GET /api/health/db` - Database health
- `GET /api/health/redis` - Redis health

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -am 'Add your feature'`
4. Push to branch: `git push origin feature/your-feature`
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

If you encounter any issues:

1. Check the troubleshooting section in DEPLOYMENT.md
2. Review error logs in the console/terminal
3. Ensure all prerequisites are installed
4. Verify environment variables are set correctly

## 🚀 Deployment

For production deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

---

Built with ❤️ using modern web technologies.

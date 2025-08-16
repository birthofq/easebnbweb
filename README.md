# Khomphy - Vacation Rental Platform

A comprehensive full-stack vacation rental platform built with React.js and Node.js, featuring property listings, booking management, payment processing, and host earnings dashboards.

## 🚀 Features

### Core Features

- **User Authentication & Authorization** - Role-based access (Guest, Host, Admin)
- **Property Management** - CRUD operations for vacation rentals
- **Booking System** - Complete reservation workflow
- **Payment Integration** - Secure payments via Paystack
- **Host Earnings Dashboard** - Analytics and payout management
- **Admin Panel** - User and property management
- **Search & Filters** - Advanced property discovery
- **Review System** - Guest reviews and ratings
- **Email Verification** - Secure account verification
- **File Uploads** - Image management via Cloudinary

### Technical Features

- **PWA Support** - Offline functionality and app-like experience
- **Responsive Design** - Mobile-first approach
- **Security** - Rate limiting, CSRF protection, input sanitization
- **Monitoring** - Comprehensive logging and security alerts
- **Testing** - Unit, integration, and E2E tests
- **API Documentation** - Interactive Swagger documentation
- **Caching** - Redis integration for performance
- **Real-time Features** - Live notifications and updates

## 🏗️ Architecture

```
easebnbweb/
├── frontend/                 # React.js application
│   ├── public/              # Static assets and PWA files
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── context/        # React Context providers
│   │   ├── services/       # API service functions
│   │   ├── utils/          # Utility functions
│   │   ├── styles/         # CSS and responsive styles
│   │   └── tests/          # Frontend tests
│   └── package.json
├── backend/                 # Node.js/Express API
│   ├── config/             # Configuration files
│   ├── middleware/         # Express middleware
│   ├── models/             # MongoDB/Mongoose models
│   ├── routes/             # API route handlers
│   ├── services/           # Business logic services
│   ├── utils/              # Utility functions
│   ├── tests/              # Backend tests
│   ├── logs/               # Application logs
│   └── package.json
└── README.md
```

## 🛠️ Technology Stack

### Frontend

- **React.js 18+** - UI framework
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **React Context** - State management
- **CSS3** - Styling with responsive design
- **PWA** - Progressive Web App features

### Backend

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Cloudinary** - Image storage
- **Paystack** - Payment processing
- **Winston** - Logging
- **Jest** - Testing framework

### Infrastructure & DevOps

- **Redis** - Caching and session storage
- **Nginx** - Reverse proxy (production)
- **Docker** - Containerization
- **GitHub Actions** - CI/CD pipeline

## 📋 Prerequisites

- **Node.js** >= 16.0.0
- **npm** >= 8.0.0
- **MongoDB** >= 5.0
- **Redis** >= 6.0 (optional, for caching)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/birthofq/easebnbweb.git
cd easebnbweb
```

### 2. Install Dependencies

#### Backend

```bash
cd backend
npm install
```

#### Frontend

```bash
cd frontend
npm install
```

### 3. Environment Configuration

#### Backend (.env)

```bash
# Server Configuration
NODE_ENV=development
PORT=5000

# Database
MONGODB_URI=mongodb://localhost:27017/easebnb
MONGODB_TEST_URI=mongodb://localhost:27017/easebnb_test

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=30d

# Cloudinary (Image Storage)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email Configuration (NodeMailer)
EMAIL_FROM=noreply@easebnb.com
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587

# Payment Processing (Paystack)
PAYSTACK_SECRET_KEY=sk_test_your-secret-key
PAYSTACK_PUBLIC_KEY=pk_test_your-public-key

# Redis (Optional)
REDIS_URL=redis://localhost:6379

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Frontend URL
FRONTEND_URL=http://localhost:3000
```

#### Frontend (.env)

```bash
# API Configuration
REACT_APP_API_URL=http://localhost:5000
REACT_APP_PAYSTACK_PUBLIC_KEY=pk_test_your-public-key

# PWA Configuration
REACT_APP_VAPID_PUBLIC_KEY=your-vapid-public-key

# Analytics (Optional)
REACT_APP_GA_TRACKING_ID=GA_MEASUREMENT_ID
```

### 4. Database Setup

```bash
# Start MongoDB service
sudo systemctl start mongod

# Start Redis (optional)
sudo systemctl start redis
```

### 5. Run the Application

#### Development Mode

```bash
# Backend (Terminal 1)
cd backend
npm run dev

# Frontend (Terminal 2)
cd frontend
npm start
```

#### Production Mode

```bash
# Backend
cd backend
npm start

# Frontend (build and serve)
cd frontend
npm run build
npx serve -s build -l 3000
```

## 🧪 Testing

### Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run tests with coverage
npm run test:ci

# Run specific test files
npm test -- tests/models/User.test.js
npm test -- tests/routes/auth.test.js
```

### Frontend Tests

```bash
cd frontend

# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run specific test files
npm test -- src/tests/components/Navbar.test.js
```

### Test Coverage Reports

- Backend: `backend/coverage/lcov-report/index.html`
- Frontend: `frontend/coverage/lcov-report/index.html`

## 📚 API Documentation

### Swagger Documentation

Access interactive API documentation at:

- **Development**: http://localhost:5000/api-docs
- **Production**: https://your-domain.com/api-docs

### Generate Documentation

```bash
cd backend
npm run docs:generate
```

### Key API Endpoints

#### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/forgot-password` - Password reset request
- `POST /api/auth/reset-password` - Reset password with token
- `GET /api/auth/verify-email/:token` - Email verification

#### Properties

- `GET /api/properties` - List properties with filters
- `GET /api/properties/:id` - Get property details
- `POST /api/properties` - Create property (Host only)
- `PUT /api/properties/:id` - Update property (Host only)
- `DELETE /api/properties/:id` - Delete property (Host only)

#### Bookings

- `POST /api/bookings` - Create booking
- `GET /api/bookings/my-bookings` - User's bookings
- `GET /api/bookings/host-bookings` - Host's property bookings
- `PUT /api/bookings/:id` - Update booking status

#### Users

- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `POST /api/users/upload-documents` - Upload verification documents

## 🔒 Security Features

### Implemented Security Measures

- **Authentication**: JWT-based with secure token handling
- **Authorization**: Role-based access control (RBAC)
- **Rate Limiting**: Configurable limits per endpoint
- **Input Validation**: Server-side validation and sanitization
- **CSRF Protection**: Cross-site request forgery prevention
- **XSS Prevention**: Input sanitization and output encoding
- **SQL Injection**: MongoDB and parameterized queries
- **Password Security**: Bcrypt hashing with salt
- **File Upload Security**: Type and size validation
- **Security Headers**: Helmet.js implementation
- **Audit Logging**: Comprehensive security event tracking

### Security Monitoring

```bash
# View security logs
tail -f backend/logs/security.log

# Generate security report
curl -H "Authorization: Bearer <admin-token>" \
     http://localhost:5000/api/security/report?timeframe=24h
```

## 📱 Progressive Web App (PWA)

### PWA Features

- **Offline Support** - Core functionality works offline
- **Install Prompt** - Add to home screen
- **Push Notifications** - Real-time updates
- **Background Sync** - Sync data when online
- **Responsive Design** - Works on all devices
- **App Shell** - Fast loading with service worker

### PWA Testing

```bash
# Test PWA features
npm run lighthouse

# Check manifest
curl http://localhost:3000/manifest.json

# Test service worker
chrome://inspect/#service-workers
```

## 🚀 Deployment

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# Build individual containers
docker build -t easebnb-backend ./backend
docker build -t easebnb-frontend ./frontend
```

### Production Deployment Checklist

- [ ] Environment variables configured
- [ ] Database indexes created
- [ ] SSL certificates installed
- [ ] Monitoring setup (logs, metrics)
- [ ] Backup strategy implemented
- [ ] Security audit completed
- [ ] Performance testing done
- [ ] CDN configured for static assets

### Performance Optimization

- **Database Indexing** - Run `npm run db:indexes`
- **Caching Strategy** - Redis for session and API caching
- **Image Optimization** - Cloudinary automatic optimization
- **Code Splitting** - React lazy loading
- **Bundle Analysis** - `npm run analyze`

## 🔧 Configuration

### Rate Limiting Configuration

```javascript
// backend/middleware/rateLimiting.js
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
```

### Logging Configuration

```javascript
// backend/config/logger.js
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});
```

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Issues

```bash
# Check MongoDB status
sudo systemctl status mongod

# Check connection string
echo $MONGODB_URI
```

#### File Upload Issues

```bash
# Check Cloudinary configuration
node -e "console.log(process.env.CLOUDINARY_CLOUD_NAME)"

# Test file permissions
ls -la backend/uploads/
```

#### Authentication Issues

```bash
# Verify JWT secret
node -e "console.log(require('jsonwebtoken').verify('your-token', 'your-secret'))"

# Check token in browser
localStorage.getItem('token')
```

### Debug Mode

```bash
# Backend debug mode
DEBUG=easebnb:* npm run dev

# Frontend debug mode
REACT_APP_DEBUG=true npm start
```

## 📈 Monitoring & Analytics

### Application Monitoring

- **Logs**: Winston logger with rotation
- **Performance**: Response time tracking
- **Errors**: Centralized error handling
- **Security**: Audit trail for sensitive operations

### Health Checks

```bash
# API health check
curl http://localhost:5000/health

# Database health
curl http://localhost:5000/api/health/db

# Redis health (if configured)
curl http://localhost:5000/api/health/redis
```

## 🤝 Contributing

### Development Workflow

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Run tests: `npm test`
5. Commit changes: `git commit -m 'Add amazing feature'`
6. Push to branch: `git push origin feature/amazing-feature`
7. Submit a pull request

### Code Standards

- **ESLint** - JavaScript linting
- **Prettier** - Code formatting
- **Conventional Commits** - Commit message format
- **Test Coverage** - Minimum 80% coverage required

### Pull Request Checklist

- [ ] Tests pass (`npm test`)
- [ ] Linting passes (`npm run lint`)
- [ ] Documentation updated
- [ ] Security review completed
- [ ] Performance impact assessed

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Nonso John** - [@birthofq](https://github.com/birthofq)

## 🙏 Acknowledgments

- React.js team for the amazing framework
- Express.js community for the robust backend framework
- MongoDB team for the flexible database
- Cloudinary for image management services
- Paystack for payment processing
- All contributors and users of this project

## 📞 Support

### Getting Help

- **Documentation**: Check this README and API docs
- **Issues**: [GitHub Issues](https://github.com/birthofq/easebnbweb/issues)
- **Discussions**: [GitHub Discussions](https://github.com/birthofq/easebnbweb/discussions)

### Reporting Security Issues

Please report security vulnerabilities to: security@easebnb.com

---

**Made with ❤️ for the travel community**

# MERN Stack Airbnb Clone - Project Structure

## Project Directory Structure

```
airbnb-clone/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Property.js
│   │   ├── Booking.js
│   │   └── Review.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── properties.js
│   │   ├── bookings.js
│   │   └── reviews.js
│   ├── middleware/
│   │   └── auth.js
│   ├── uploads/           # For file uploads (optional)
│   ├── server.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── public/
│   │   ├── index.html
│   │   └── favicon.ico
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.js
│   │   │   ├── PropertyCard.js
│   │   │   ├── SearchFilters.js
│   │   │   ├── ProtectedRoute.js
│   │   │   ├── BookingModal.js
│   │   │   └── ReviewCard.js
│   │   ├── pages/
│   │   │   ├── Home.js
│   │   │   ├── PropertyDetails.js
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Dashboard.js
│   │   │   ├── BookingHistory.js
│   │   │   └── AddProperty.js
│   │   ├── context/
│   │   │   ├── AuthContext.js
│   │   │   └── PropertyContext.js
│   │   ├── styles/         # CSS files
│   │   │   └── App.css
│   │   ├── utils/          # Helper functions
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
├── README.md
└── .gitignore
```

## Setup Instructions

### 1. Initialize the Project

```bash
# Create main project directory
mkdir airbnb-clone
cd airbnb-clone

# Create backend and frontend directories
mkdir backend frontend
```

### 2. Backend Setup

```bash
cd backend

# Initialize npm
npm init -y

# Install dependencies
npm install express mongoose bcryptjs jsonwebtoken cors dotenv multer cloudinary

# Install dev dependencies
npm install --save-dev nodemon

# Create directory structure
mkdir models routes middleware uploads
```

Create the files from the provided code:

- Copy server.js to backend/
- Copy all model files to backend/models/
- Copy all route files to backend/routes/
- Copy auth.js to backend/middleware/
- Create .env file with your environment variables

### 3. Frontend Setup

```bash
cd ../frontend

# Create React app
npx create-react-app .

# Install additional dependencies
npm install react-router-dom axios react-datepicker

# Create directory structure
mkdir src/components src/pages src/context src/styles src/utils
```

Copy all the React components and pages from the provided code to their respective directories.

### 4. Environment Variables

Create `backend/.env`:

```
MONGODB_URI=mongodb://localhost:27017/airbnb_clone
JWT_SECRET=your_jwt_secret_here_make_it_long_and_random
PORT=5000
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### 5. Package.json Scripts

**Backend package.json scripts:**

```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  }
}
```

**Frontend package.json scripts:**

```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  },
  "proxy": "http://localhost:5000"
}
```

### 6. Running the Application

**Terminal 1 (Backend):**

```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend):**

```bash
cd frontend
npm start
```

### 7. Additional Files to Create

**Root .gitignore:**

```
# Dependencies
node_modules/
*/node_modules/

# Environment variables
.env
*/.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# Build outputs
build/
dist/

# IDE
.vscode/
.idea/

# OS generated files
.DS_Store
Thumbs.db
```

**Root README.md:**

```markdown
# Airbnb Clone - MERN Stack

A full-stack web application clone of Airbnb built with MongoDB, Express.js, React, and Node.js.

## Features

- User authentication and authorization
- Property listing and search
- Booking system
- Review system
- Responsive design
- Image upload functionality

## Prerequisites

- Node.js (v14 or higher)
- MongoDB
- npm or yarn

## Installation

1. Clone the repository
2. Install backend dependencies: `cd backend && npm install`
3. Install frontend dependencies: `cd frontend && npm install`
4. Set up environment variables in backend/.env
5. Start MongoDB service
6. Run backend: `cd backend && npm run dev`
7. Run frontend: `cd frontend && npm start`

## API Endpoints

- Auth: `/api/auth/`
- Users: `/api/users/`
- Properties: `/api/properties/`
- Bookings: `/api/bookings/`
- Reviews: `/api/reviews/`
```

## Best Practices Implemented

1. **Separation of Concerns**: Backend and frontend are completely separate
2. **Modular Structure**: Routes, models, and middleware are organized in separate files
3. **Environment Variables**: Sensitive data is stored in .env files
4. **Authentication Middleware**: Protected routes use JWT authentication
5. **Error Handling**: Proper error responses and validation
6. **Context API**: React context for state management
7. **Component Reusability**: Reusable components for common UI elements

## Next Steps

1. Add CSS styling to make it visually appealing
2. Implement image upload functionality
3. Add payment integration (Stripe)
4. Add email notifications
5. Implement real-time chat
6. Add map integration
7. Add advanced search filters
8. Implement admin panel
9. Add unit and integration tests
10. Deploy to production (Heroku, Vercel, etc.)

This structure provides a solid foundation for a production-ready Airbnb clone with room for expansion and additional features.

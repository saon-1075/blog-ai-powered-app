# AI-Enabled Full Stack Blog App

A modern, AI-powered blog application built with the MERN stack, featuring Google Gemini AI integration for content generation and ImageKit for image management.

## 🚀 Features

### Core Features
- **AI Content Generation**: Generate blog posts, titles, excerpts, and SEO metadata using Google Gemini AI
- **Rich Text Editor**: Create and edit posts with a powerful WYSIWYG editor
- **Image Management**: Upload, transform, and manage images with ImageKit integration
- **User Authentication**: Secure Firebase authentication with Google OAuth
- **Admin Panel**: Comprehensive admin dashboard for user and content management
- **Responsive Design**: Mobile-first design with Material-UI components
- **SEO Optimization**: AI-generated meta tags and SEO-friendly URLs

### AI-Powered Features
- Content generation and improvement
- Automatic tag generation
- SEO metadata creation
- Writing assistance chat
- Content optimization suggestions

### Technical Features
- JWT-based authentication
- MongoDB database with Mongoose ODM
- RESTful API architecture
- Protected routes and role-based access
- Image optimization and CDN delivery
- Real-time content preview
- Pagination and search functionality

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Firebase Admin** - Authentication
- **Google Gemini AI** - AI content generation
- **ImageKit** - Image management
- **JWT** - Token-based authentication

### Frontend
- **React.js** - UI library
- **Material-UI** - Component library
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Firebase** - Authentication
- **React Quill** - Rich text editor

## 📋 Prerequisites

Before running this application, make sure you have:

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- Firebase project with authentication enabled
- Google Gemini API key
- ImageKit account

## 🔧 Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd ai-blog-app
```

### 2. Install dependencies
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install --legacy-peer-deps
```

### 3. Environment Configuration

#### Backend Environment (.env)
Create a `.env` file in the `backend` directory:

```env
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/ai-blog-app

# Server Configuration
PORT=5000
NODE_ENV=development

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Google Gemini API
GEMINI_API_KEY=your-gemini-api-key

# ImageKit Configuration
IMAGEKIT_PUBLIC_KEY=your-imagekit-public-key
IMAGEKIT_PRIVATE_KEY=your-imagekit-private-key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your-imagekit-id

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=your-firebase-admin-email
FIREBASE_PRIVATE_KEY=your-firebase-private-key

# CORS Origin
CORS_ORIGIN=http://localhost:3000
```

#### Frontend Environment (.env)
Create a `.env` file in the `frontend` directory:

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_IMAGEKIT_PUBLIC_KEY=your-imagekit-public-key
REACT_APP_IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your-imagekit-id
```

### 4. Firebase Configuration
Update the Firebase configuration in `frontend/src/config/firebase.js` with your Firebase project credentials.

## 🚀 Running the Application

### Development Mode
```bash
# Run both frontend and backend concurrently
npm run dev

# Or run them separately:

# Backend only
npm run server

# Frontend only
npm run client
```

### Production Mode
```bash
# Build frontend
npm run build

# Start backend
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 📁 Project Structure

```
ai-blog-app/
├── backend/
│   ├── config/
│   │   ├── database.js
│   │   └── firebase.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── User.js
│   │   └── Post.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── posts.js
│   │   ├── ai.js
│   │   ├── upload.js
│   │   └── admin.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   └── layout/
│   │   ├── config/
│   │   │   ├── api.js
│   │   │   └── firebase.js
│   │   ├── contexts/
│   │   │   └── AuthContext.js
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   └── ...
│   │   ├── App.js
│   │   └── index.js
│   ├── .env
│   └── package.json
├── package.json
└── README.md
```

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register/login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/logout` - Logout user

### Posts
- `GET /api/posts` - Get all published posts
- `GET /api/posts/:slug` - Get single post by slug
- `POST /api/posts` - Create new post (authenticated)
- `PUT /api/posts/:id` - Update post (authenticated)
- `DELETE /api/posts/:id` - Delete post (authenticated)
- `POST /api/posts/:id/like` - Like/unlike post (authenticated)
- `POST /api/posts/:id/comments` - Add comment (authenticated)

### AI Features
- `POST /api/ai/generate-content` - Generate AI content
- `POST /api/ai/improve-content` - Improve existing content
- `POST /api/ai/generate-tags` - Generate tags for content
- `POST /api/ai/generate-seo` - Generate SEO metadata
- `POST /api/ai/chat` - AI writing assistance

### Image Upload
- `POST /api/upload/image` - Upload single image
- `POST /api/upload/multiple` - Upload multiple images
- `DELETE /api/upload/:fileId` - Delete image
- `GET /api/upload/list` - List uploaded images

### Admin
- `GET /api/admin/dashboard` - Admin dashboard stats
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/users/:id` - Update user
- `GET /api/admin/posts` - Get all posts
- `PUT /api/admin/posts/:id/status` - Update post status

## 🔑 User Roles

- **User**: Can create, edit, and delete their own posts
- **Moderator**: Can moderate comments and posts
- **Admin**: Full access to all features and admin panel

## 🎨 UI Components

The application uses Material-UI components with a custom theme:
- Responsive navigation bar
- Modern card-based layouts
- Loading states and error handling
- Form validation and feedback
- Mobile-optimized design

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB Atlas or your preferred MongoDB hosting
2. Configure environment variables for production
3. Deploy to platforms like Heroku, Railway, or DigitalOcean

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy to platforms like Vercel, Netlify, or AWS S3

### Environment Variables for Production
Make sure to update all environment variables for production, especially:
- Database connection strings
- API keys and secrets
- CORS origins
- Firebase configuration

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit your changes: `git commit -am 'Add new feature'`
4. Push to the branch: `git push origin feature/new-feature`
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Google Gemini AI for content generation
- ImageKit for image management
- Firebase for authentication
- Material-UI for the component library
- MongoDB for the database

## 📞 Support

For support, email support@aiblog.com or create an issue in the repository.

---

Built with ❤️ using the MERN stack and AI technology.
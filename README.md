# WhiteBoard Frontend

A modern, responsive frontend for the real-time collaborative whiteboard application built with React, Vite, and Redux Toolkit.

## Features

- **Modern Build System**: Vite for fast development and optimized builds
- **Authentication System**: Complete signup/login with form validation
- **State Management**: Redux Toolkit for predictable state management
- **Real-time Communication**: Socket.IO client integration
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Form Handling**: React Hook Form with comprehensive validation
- **User Feedback**: Toast notifications for success/error states
- **Protected Routes**: Authentication-based route protection
- **Modern UI/UX**: Beautiful, accessible interface with smooth animations

## Tech Stack

- **Build Tool**: Vite
- **Framework**: React 18
- **State Management**: Redux Toolkit
- **Routing**: React Router DOM
- **Styling**: Tailwind CSS
- **Forms**: React Hook Form
- **HTTP Client**: Axios
- **Real-time**: Socket.IO Client
- **Notifications**: React Hot Toast
- **Icons**: Lucide React
- **Utilities**: clsx, tailwind-merge

## Project Structure

```
WhiteBoard_Frontend/
├── index.html              # Main HTML entry point
├── vite.config.js          # Vite configuration
├── tailwind.config.js      # Tailwind CSS configuration
├── postcss.config.js       # PostCSS configuration
├── package.json            # Dependencies and scripts
├── .eslintrc.cjs          # ESLint configuration
└── src/
    ├── main.jsx           # Application entry point
    ├── App.jsx            # Main App component
    ├── index.css          # Global styles
    ├── store/             # Redux store
    │   ├── store.js       # Store configuration
    │   └── slices/        # Redux slices
    │       └── authSlice.js
    ├── services/          # API services
    │   └── authAPI.js     # Authentication API
    └── components/        # React components
        ├── common/        # Shared components
        │   ├── LoadingSpinner.jsx
        │   └── ProtectedRoute.jsx
        ├── auth/          # Authentication components
        │   ├── Login.jsx
        │   └── Register.jsx
        └── dashboard/     # Dashboard components
            └── Dashboard.jsx
```

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd WhiteBoard_Frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the root directory:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

The application will start on `http://localhost:3000`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint      

## Features Overview

### Authentication

- **User Registration**: Complete signup form with validation
- **User Login**: Secure login with JWT token storage
- **Profile Management**: View and update user profile
- **Protected Routes**: Automatic redirection for unauthenticated users
- **Persistent Sessions**: JWT tokens stored in localStorage

### Dashboard

- **Welcome Interface**: Personalized greeting with user information
- **Statistics Cards**: Overview of whiteboard usage and collaboration
- **Quick Actions**: Easy access to common tasks
- **Recent Whiteboards**: List of recently accessed boards
- **Responsive Navigation**: Mobile-friendly sidebar navigation
- **User Menu**: Profile information and logout functionality

### State Management

- **Redux Toolkit**: Modern Redux with simplified setup
- **Async Thunks**: Handle API calls and async operations
- **Persistent State**: Authentication state persists across sessions
- **Error Handling**: Centralized error management with toast notifications

### Form Handling

- **React Hook Form**: Efficient form management with validation
- **Real-time Validation**: Instant feedback on form inputs
- **Password Visibility**: Toggle password field visibility
- **Comprehensive Validation**: Client-side validation matching backend rules

## Component Architecture

### Common Components

- **LoadingSpinner**: Reusable loading indicator
- **ProtectedRoute**: Authentication guard for routes

### Authentication Components

- **Login**: User login form with validation
- **Register**: User registration form with comprehensive validation

### Dashboard Components

- **Dashboard**: Main dashboard with statistics and navigation

## Styling

### Tailwind CSS

- **Custom Color Palette**: Primary and secondary color schemes
- **Responsive Design**: Mobile-first approach
- **Custom Animations**: Fade-in, slide-up, and bounce animations
- **Component Classes**: Reusable utility classes for buttons, inputs, etc.

### Design System

- **Consistent Spacing**: Tailwind's spacing scale
- **Typography**: Inter font family with proper hierarchy
- **Color System**: Semantic color usage for different states
- **Interactive States**: Hover, focus, and active states

## API Integration

### Authentication API

- **Base Configuration**: Axios instance with interceptors
- **Token Management**: Automatic JWT token attachment
- **Error Handling**: Centralized error handling with automatic logout
- **Request/Response Interceptors**: Global request/response processing

### API Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/logout` - User logout

## Environment Variables

- `VITE_API_URL` - Backend API base URL (default: http://localhost:5000/api)

## Development Guidelines

### Code Style

- Use functional components with hooks
- Follow React best practices
- Use TypeScript for better type safety (future enhancement)
- Implement proper error boundaries
- Write clean, readable code with comments

### Component Structure

- Keep components small and focused
- Use proper prop validation
- Implement proper loading and error states
- Follow consistent naming conventions

### State Management

- Use Redux Toolkit for global state
- Keep local state in components when appropriate
- Use selectors for derived state
- Implement proper loading states

## Future Features

- **Whiteboard Canvas**: Real-time drawing and collaboration
- **File Upload**: Image and document upload functionality
- **Real-time Chat**: In-app messaging system
- **User Presence**: Show who's currently online
- **Whiteboard Templates**: Pre-made templates for common use cases
- **Export/Import**: Save and load whiteboard data
- **Dark Mode**: Theme switching functionality
- **Offline Support**: PWA capabilities

## Performance Optimization

- **Code Splitting**: Route-based code splitting
- **Lazy Loading**: Component lazy loading
- **Optimized Builds**: Vite's fast build system
- **Image Optimization**: Automatic image optimization
- **Bundle Analysis**: Built-in bundle analyzer

## Testing

```bash
# Run tests (when implemented)
npm test

# Run tests in watch mode
npm run test:watch
```

## Production Deployment

1. Build the application:
   ```bash
   npm run build
   ```

2. The build output will be in the `dist/` directory

3. Deploy the `dist/` folder to your hosting service

4. Configure environment variables for production

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Follow the coding standards
4. Add tests for new features
5. Submit a pull request

## License

MIT License 
# Todo App API

A comprehensive Todo application with user authentication, task management, and rating system built with Node.js, Express, MongoDB, and JWT.

## Features

- **User Authentication**: Register, login, logout with JWT tokens
- **Password Security**: Bcrypt hashing with salt rounds
- **Task Management**: Create, read, update, delete tasks
- **Task Rating**: Rate completed tasks (1-5 stars)
- **MongoDB Aggregation**: Advanced statistics and analytics
- **Input Validation**: Comprehensive request validation
- **Security**: Helmet, CORS, rate limiting
- **Error Handling**: Structured error responses
- **MVC Architecture**: Clean separation of concerns with controllers and validations

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Validation**: express-validator
- **Security**: helmet, cors, express-rate-limit
- **Architecture**: MVC pattern with organized folder structure

## Project Structure

```
ToDoApp/
├── controllers/          # Route handlers (business logic)
│   ├── authController.js     # Authentication logic
│   ├── taskController.js     # Task management logic
│   ├── userController.js     # User management logic
│   └── index.js             # Controller exports
├── middleware/           # Custom middleware
│   └── auth.js              # JWT authentication middleware
├── models/              # Database models (Mongoose schemas)
│   ├── User.js              # User model
│   └── Task.js              # Task model
├── routes/              # API routes (clean, only routing)
│   ├── auth.js              # Authentication routes
│   ├── tasks.js             # Task routes
│   └── users.js             # User routes
├── validations/         # Input validation rules
│   ├── authValidation.js    # Auth validation rules
│   ├── taskValidation.js    # Task validation rules
│   ├── userValidation.js    # User validation rules
│   └── index.js             # Validation exports
├── utils/               # Utility functions
│   └── helpers.js           # Helper functions
├── config/              # Configuration files
│   └── database.js          # Database connection
├── .env                 # Environment variables
├── .gitignore          # Git ignore rules
├── package.json        # Dependencies and scripts
├── server.js           # Application entry point
└── README.md           # Project documentation
```

## Architecture

The application follows the **MVC (Model-View-Controller)** pattern with additional layers for better organization:

- **Models**: Define data structure and database interactions (Mongoose schemas)
- **Controllers**: Handle business logic and request/response processing
- **Routes**: Define API endpoints and apply middleware/validation
- **Validations**: Centralized input validation rules
- **Middleware**: Custom middleware for authentication, error handling, etc.
- **Utils**: Reusable utility functions and helpers

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ToDoApp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   
   Create a `.env` file in the root directory:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/todoapp
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   JWT_EXPIRE=7d
   FRONTEND_URL=http://localhost:3000
   BCRYPT_SALT_ROUNDS=12
   ```

4. **Start MongoDB**
   ```bash
   # Make sure MongoDB is running on your system
   mongod
   ```

5. **Run the application**
   ```bash
   # Development mode with nodemon
   npm run dev
   
   # Production mode
   npm start
   ```

## API Documentation

Base URL: `http://localhost:5000/api`

### Authentication Routes (`/api/auth`)

#### Register User
- **POST** `/api/auth/register`
- **Description**: Register a new user
- **Body**:
  ```json
  {
    "username": "johndoe",
    "email": "john@example.com",
    "password": "SecurePass123",
    "firstName": "John",
    "lastName": "Doe"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "user": {
        "_id": "user_id",
        "username": "johndoe",
        "email": "john@example.com",
        "firstName": "John",
        "lastName": "Doe",
        "isActive": true,
        "createdAt": "2024-01-01T00:00:00.000Z"
      },
      "token": "jwt_token_here"
    }
  }
  ```

#### Login User
- **POST** `/api/auth/login`
- **Description**: Login with email/username and password
- **Body**:
  ```json
  {
    "login": "john@example.com", // or username
    "password": "SecurePass123"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "user": { /* user object */ },
      "token": "jwt_token_here"
    }
  }
  ```

#### Get Current User
- **GET** `/api/auth/me`
- **Description**: Get current authenticated user
- **Headers**: `Authorization: Bearer <token>`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "user": { /* user object */ }
    }
  }
  ```

#### Change Password
- **PUT** `/api/auth/change-password`
- **Description**: Change user password
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
  ```json
  {
    "currentPassword": "oldPassword",
    "newPassword": "newSecurePass123"
  }
  ```

#### Logout
- **POST** `/api/auth/logout`
- **Description**: Logout user (client should remove token)
- **Headers**: `Authorization: Bearer <token>`

### Task Routes (`/api/tasks`)

All task routes require authentication (`Authorization: Bearer <token>`)

#### Create Task
- **POST** `/api/tasks`
- **Description**: Create a new task
- **Body**:
  ```json
  {
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "status": "pending", // optional: pending, in-progress, completed
    "priority": "high", // optional: low, medium, high
    "dueDate": "2024-12-31T23:59:59.000Z", // optional
    "category": "Work", // optional
    "tags": ["documentation", "project"], // optional
    "estimatedHours": 8 // optional
  }
  ```

#### Get All Tasks
- **GET** `/api/tasks`
- **Description**: Get all tasks with filtering and pagination
- **Query Parameters**:
  - `page`: Page number (default: 1)
  - `limit`: Tasks per page (default: 10, max: 100)
  - `status`: Filter by status (pending, in-progress, completed)
  - `priority`: Filter by priority (low, medium, high)
  - `category`: Filter by category (case-insensitive)
  - `search`: Search in title and description
  - `sortBy`: Sort field (createdAt, updatedAt, dueDate, priority, title)
  - `sortOrder`: Sort direction (asc, desc)

#### Get Task Statistics (MongoDB Aggregation)
- **GET** `/api/tasks/stats`
- **Description**: Get comprehensive task statistics using MongoDB aggregation
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "overview": {
        "totalTasks": 25,
        "completedTasks": 15,
        "pendingTasks": 8,
        "inProgressTasks": 2,
        "highPriorityTasks": 5,
        "averageRating": 4.2,
        "totalEstimatedHours": 120,
        "totalActualHours": 95,
        "completionRate": "60.00"
      },
      "categoryBreakdown": [
        { "_id": "Work", "count": 15, "completed": 10 },
        { "_id": "Personal", "count": 10, "completed": 5 }
      ],
      "priorityBreakdown": [
        { "_id": "high", "count": 5, "completed": 3 },
        { "_id": "medium", "count": 15, "completed": 10 },
        { "_id": "low", "count": 5, "completed": 2 }
      ],
      "monthlyTrend": [
        { "_id": { "year": 2024, "month": 1 }, "count": 8, "completed": 5 }
      ]
    }
  }
  ```

#### Get Single Task
- **GET** `/api/tasks/:id`
- **Description**: Get a specific task by ID

#### Update Task
- **PUT** `/api/tasks/:id`
- **Description**: Update a task
- **Body**: Same as create task (all fields optional)

#### Rate Task
- **PUT** `/api/tasks/:id/rate`
- **Description**: Rate a completed task
- **Body**:
  ```json
  {
    "rating": 5, // 1-5 stars
    "ratingComment": "Excellent work completed on time" // optional
  }
  ```

#### Delete Task
- **DELETE** `/api/tasks/:id`
- **Description**: Delete a task

### User Routes (`/api/users`)

All user routes require authentication (`Authorization: Bearer <token>`)

#### Get User Profile
- **GET** `/api/users/profile`
- **Description**: Get current user's profile

#### Update User Profile
- **PUT** `/api/users/profile`
- **Description**: Update user profile
- **Body**:
  ```json
  {
    "username": "newusername", // optional
    "email": "newemail@example.com", // optional
    "firstName": "NewFirstName", // optional
    "lastName": "NewLastName" // optional
  }
  ```

#### Get Dashboard Data (MongoDB Aggregation)
- **GET** `/api/users/dashboard`
- **Description**: Get comprehensive dashboard data using MongoDB aggregation
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "user": { /* user info */ },
      "overview": {
        "totalTasks": 25,
        "completedTasks": 15,
        "pendingTasks": 8,
        "inProgressTasks": 2,
        "overdueTasks": 3,
        "averageRating": 4.2,
        "completionRate": "60.00"
      },
      "recentTasks": [ /* last 5 recent tasks */ ],
      "upcomingTasks": [ /* tasks due in next 7 days */ ],
      "highPriorityTasks": [ /* high priority incomplete tasks */ ],
      "completionTrend": [ /* daily completion data for last 30 days */ ]
    }
  }
  ```

#### Deactivate Account
- **DELETE** `/api/users/account`
- **Description**: Deactivate user account (soft delete)
- **Body**:
  ```json
  {
    "password": "userPassword"
  }
  ```

#### Reactivate Account
- **PUT** `/api/users/reactivate`
- **Description**: Reactivate deactivated account
- **Body**:
  ```json
  {
    "password": "userPassword"
  }
  ```

## Utility Routes

#### Health Check
- **GET** `/api/health`
- **Description**: Check API health status
- **Response**:
  ```json
  {
    "status": "OK",
    "message": "Todo App API is running",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
  ```

## Error Responses

All endpoints return structured error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [ /* validation errors if applicable */ ]
}
```

### Common HTTP Status Codes

- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid/missing token)
- `404`: Not Found
- `429`: Too Many Requests (rate limited)
- `500`: Internal Server Error

## Security Features

1. **Password Hashing**: Bcrypt with configurable salt rounds
2. **JWT Authentication**: Secure token-based authentication
3. **Input Validation**: Comprehensive request validation
4. **Rate Limiting**: Prevents API abuse
5. **CORS**: Cross-origin resource sharing
6. **Helmet**: Security headers
7. **Environment Variables**: Sensitive data protection

## MongoDB Aggregation Examples

The API uses MongoDB aggregation pipelines in several endpoints:

1. **Task Statistics** (`/api/tasks/stats`):
   - Groups tasks by status, priority, and category
   - Calculates averages and sums
   - Monthly trend analysis

2. **Dashboard Data** (`/api/users/dashboard`):
   - Uses `$facet` to run multiple aggregation pipelines
   - Filters recent and upcoming tasks
   - Completion trend analysis

## Data Models

### User Model
```javascript
{
  username: String (unique, 3-30 chars),
  email: String (unique, valid email),
  password: String (hashed, min 6 chars),
  firstName: String (max 50 chars),
  lastName: String (max 50 chars),
  isActive: Boolean (default: true),
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Task Model
```javascript
{
  title: String (required, max 100 chars),
  description: String (max 500 chars),
  status: String (enum: pending, in-progress, completed),
  priority: String (enum: low, medium, high),
  dueDate: Date,
  category: String (max 50 chars),
  tags: [String] (max 30 chars each),
  rating: Number (1-5),
  ratingComment: String (max 200 chars),
  user: ObjectId (ref: User),
  isCompleted: Boolean,
  completedAt: Date,
  estimatedHours: Number,
  actualHours: Number,
  createdAt: Date,
  updatedAt: Date
}
```

## Testing the API

You can test the API using tools like:
- **Postman**: Import the API collection
- **curl**: Command line HTTP client
- **Thunder Client**: VS Code extension
- **Insomnia**: REST API client

### Example curl commands:

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "Test123456",
    "firstName": "Test",
    "lastName": "User"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "login": "test@example.com",
    "password": "Test123456"
  }'

# Create Task (replace YOUR_TOKEN)
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "Test Task",
    "description": "This is a test task",
    "priority": "high"
  }'
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please open an issue in the repository.

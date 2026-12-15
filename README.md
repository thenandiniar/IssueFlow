# IssueFlow

A Jira-inspired project and issue tracking application built with React, TypeScript, Node.js and Express.

## Features
- User registration and JWT authentication
- Project creation and management
- Issue creation, listing and status updates
- Issue priorities: Low, Medium, High and Critical
- Kanban workflow board
- Issue comments and activity tracking
- Search and issue filters
- Responsive dashboard

## Tech Stack

**Frontend:** React 19, TypeScript, Vite, React Router, Axios, Lucide React.

**Backend:** Node.js, Express 5, JWT, bcryptjs, Zod, Helmet, express-rate-limit.

**Testing:** Jest, Supertest, ESLint, TypeScript.

## Project Structure
- client/ - React frontend
- server/ - Express backend and tests
- README.md - Project documentation

## Getting Started

### Prerequisites
- Node.js
- npm

### Backend Setup
1. Open a terminal in the server directory.
2. Run npm install.
3. Create a .env file using .env.example as reference.
4. Configure PORT, CLIENT_URL, JWT_SECRET and JWT_EXPIRES_IN.
5. Run npm run dev.

Backend URL: http://localhost:5000

### Frontend Setup
1. Open another terminal in the client directory.
2. Run npm install.
3. Run npm run dev.

Frontend URL: http://localhost:5173

## Available Commands

Frontend:
- npm run dev
- npm run build
- npm run lint

Backend:
- npm run dev
- npm start
- npm test

## API Overview

Base URL: http://localhost:5000/api

- POST /auth/register
- POST /auth/login
- GET /auth/me
- GET and POST /projects
- GET and POST /issues
- PATCH /issues/:id
- GET and POST /issues/:issueId/comments
- GET /projects/:projectId/activities
- GET /health

## Verification

- Backend: 27 tests passed across 5 suites.
- Frontend ESLint: passed.
- Production build: passed.

## Current Implementation Status

The backend currently uses in-memory data stores. MongoDB persistence has not yet been integrated. Data may be lost when the backend restarts.

## Future Improvements
- MongoDB Atlas integration and persistent storage
- End-to-end testing
- Application screenshots
- Demo walkthrough

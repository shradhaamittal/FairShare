# FairShare

FairShare is a full-stack expense splitting web application built to simplify managing shared expenses among friends, roommates, travel groups, and teams. The platform helps users track expenses, split bills fairly, manage payments, and stay updated with group activities — all in one place.

## Features

* User authentication and secure login
* Create and manage groups
* Add members and send friend requests
* Add, split, and track expenses
* Payment management and balance tracking
* Activity feed and notifications
* Responsive and clean user interface
* REST API based backend architecture

## Tech Stack

### Frontend

* React.js
* JavaScript
* CSS

### Backend

* Node.js
* Express.js

### Database

* MongoDB

## Project Structure

```bash
FairShare/
├── client/     # Frontend
├── server/     # Backend
```

## Installation

### Clone the repository

```bash
git clone <repository-link>
cd FairShare
```

### Setup Frontend

```bash
cd client
npm install
npm run dev
```

### Setup Backend

```bash
cd server
npm install
npm start
```

## Environment Variables

Create a `.env` file inside the server folder and add the required environment variables:

```env
PORT=
MONGODB_URI=
JWT_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EMAIL_USER=
EMAIL_PASS=
```

## Current Functionalities

* Authentication system
* Group expense management
* Expense splitting
* Payment tracking
* Notifications
* Friend request system
* Dashboard and activity tracking

## Future Improvements

* Real-time notifications
* Payment gateway integration
* Expense analytics and charts
* Mobile responsive enhancements
* AI-powered expense insights

## Contributors

* Shradha Mittal
* Harsh Vardhan

## License

This project is developed for learning and educational purposes.


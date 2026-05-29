# ⚡ SkillBazar — Complete Freelance Marketplace

Pakistan's #1 Freelance Platform — Full Stack Project

## Tech Stack
- **Frontend**: React 18, Axios, Socket.io-client
- **Backend**: Node.js, Express.js, MongoDB, Socket.io
- **Auth**: JWT + bcrypt
- **Email**: Nodemailer (Gmail)
- **Uploads**: Multer
- **Deployment**: Docker + Nginx + PM2

---

## Project Structure

```
skillbazar/
├── backend/
│   ├── controllers/        Business logic (auth, gigs, orders, payments...)
│   ├── models/             MongoDB schemas (User, Gig, Order, OTP...)
│   ├── routes/             API route definitions
│   ├── middleware/         JWT auth, admin check, file upload
│   ├── services/           Email service (nodemailer)
│   ├── scripts/            makeAdmin.js
│   ├── uploads/            User uploaded files
│   ├── server.js           Express + Socket.io entry point
│   ├── package.json
│   └── .env                Config (copy from .env and fill in)
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                 Main app UI
│   │   ├── AuthContext.jsx         JWT session management
│   │   ├── AuthScreen.jsx          Login + Register
│   │   ├── ForgotPassword.jsx      OTP password reset
│   │   ├── ChangePassword.jsx      Change password (settings)
│   │   ├── api.js                  All REST API calls
│   │   ├── uploadApi.js            File upload helpers
│   │   ├── deliveryApi.js          Order delivery API
│   │   ├── useSocket.js            Socket.io hook
│   │   ├── useGigs.js              Search + filter + pagination hook
│   │   ├── useDebounce.js          Debounce hook
│   │   ├── usePagination.js        Pagination hook
│   │   ├── SearchBar.jsx           Autocomplete search
│   │   ├── Pagination.jsx          Page navigator
│   │   ├── SortDropdown.jsx        Sort options
│   │   ├── AvatarUpload.jsx        Profile photo upload
│   │   ├── PortfolioUpload.jsx     Gig portfolio upload
│   │   ├── ImagePreview.jsx        Lightbox viewer
│   │   ├── ChatPage.jsx            Real-time chat
│   │   ├── NotificationBell.jsx    Live notification bell
│   │   ├── OrderDetail.jsx         Full order flow
│   │   ├── GigPackages.jsx         Package display (buyer)
│   │   ├── PackageBuilder.jsx      Package creator (seller)
│   │   ├── PackageSelector.jsx     Package chooser (cart)
│   │   └── admin/                  Admin panel (6 pages)
│   ├── public/
│   ├── package.json
│   └── .env
│
├── scripts/
│   ├── setup-vps.sh        One-time VPS setup
│   ├── deploy.sh           Deploy / update
│   └── backup.sh           MongoDB backup
│
├── nginx/
│   └── skillbazar.conf     Nginx config for VPS
│
├── docker-compose.yml      Production Docker
├── docker-compose.dev.yml  Development Docker
└── ecosystem.config.js     PM2 config

```

---

## Quick Start (Local)

### 1. Backend
```bash
cd backend
npm install
# Fill in your values in .env
npm run dev
# Server runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm start
# App runs on http://localhost:3000
```

### 3. Make yourself Admin
```bash
cd backend
node scripts/makeAdmin.js your@email.com
```

---

## All Features

### User
- Register / Login (JWT)
- Buyer & Seller mode toggle
- Profile with avatar upload
- Skill tags
- Profile completion meter
- Daily login reward (Rs 50)
- Referral program (Rs 500 each)
- Password reset via OTP email

### Gigs
- Create gigs with Basic/Standard/Premium packages
- Portfolio image upload (drag & drop)
- Category, skills, delivery time
- Views, clicks, CTR tracking
- Trending & AI Recommended sections
- Advanced filters + smart search
- Autocomplete suggestions
- Sort by price/rating/trending

### Orders & Payments
- Escrow payment system
- Order delivery with file upload
- Revision requests (with limit)
- Dispute resolution
- Order cancellation + refund
- JazzCash / EasyPaisa withdrawal
- Transaction history
- Promo codes (SKILL10 = 10% off)

### Communication
- Real-time chat (Socket.io)
- Typing indicator
- Online/offline status
- Read receipts
- Notification bell (live shake)

### Email Notifications
- Welcome, referral bonus
- Order placed (buyer + seller)
- Delivery submitted
- Payment released
- Revision requested
- Order cancelled, dispute, review
- Withdrawal confirmation
- OTP password reset

### Admin Panel
- Dashboard stats + charts
- User management (ban, verify, level)
- Gig management (toggle, delete)
- Order management + dispute resolve
- Withdrawal approve/reject
- Review moderation

### Deployment
- Docker + Nginx
- PM2 cluster mode
- GitHub Actions CI/CD
- Let's Encrypt SSL
- Automated MongoDB backups

---

## API Endpoints

| Category | Endpoints |
|----------|-----------|
| Auth | /register /login /me /forgot-password /verify-otp /reset-password |
| Gigs | GET/POST /gigs, /trending, /recommended, /search-suggestions |
| Orders | POST/GET /orders, /start /deliver /accept /revision /cancel /dispute |
| Messages | /conversations /:userId POST / |
| Reviews | POST / GET /gig/:id |
| Payments | /balance /transactions /withdraw /account |
| Notifications | GET / /read-all /:id/read |
| Users | /profile /avatar /analytics |
| Admin | /stats /users /gigs /orders /withdrawals /reviews |

---

## Environment Variables

### Backend (.env)
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/skillbazar
JWT_SECRET=your_long_secret
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_app_password
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```
# skill-bazar

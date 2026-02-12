# JWT Authentication Implementation

## Overview
Secure JWT authentication with access and refresh tokens following best practices.

---

## Token Configuration

### Access Token
- **Expiry:** 15 minutes
- **Storage:** localStorage (frontend)
- **Usage:** API authorization via `Authorization: Bearer <token>`
- **Secret:** `JWT_SECRET` in `.env`

### Refresh Token
- **Expiry:** 7 days
- **Storage:** 
  - HTTP-only secure cookie (frontend)
  - MongoDB database (backend)
- **Usage:** Generate new access tokens
- **Secret:** `JWT_REFRESH_SECRET` in `.env`

---

## API Endpoints

### 1. Login (Google OAuth)
```
GET /api/v1/auth/google
```
Redirects to Google OAuth consent screen.

**Response:**
- Redirects to frontend with access token in URL
- Sets refresh token in HTTP-only cookie

### 2. Refresh Access Token
```
POST /api/v1/auth/refresh
```
**Headers:** Cookie with refreshToken

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Access token refreshed"
}
```

**Features:**
- Token rotation (old refresh token revoked)
- New refresh token issued
- Automatic in Axios interceptor

### 3. Logout
```
POST /api/v1/auth/logout
```
**Headers:** `Authorization: Bearer <accessToken>`

**Response:**
```json
{
  "success": true,
  "data": {},
  "message": "User logged out successfully"
}
```

**Actions:**
- Revokes refresh token from database
- Clears refresh token cookie
- Invalidates all user sessions

### 4. Protected Route Example
```
GET /api/v1/auth/me
```
**Headers:** `Authorization: Bearer <accessToken>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "email": "user@grazitti.com",
    "name": "John Doe"
  }
}
```

---

## Backend Implementation

### Files Created/Modified:

1. **`src/models/RefreshToken.js`**
   - MongoDB model for refresh tokens
   - Auto-expiry with TTL index

2. **`src/utils/jwtUtils.js`**
   - Token generation functions
   - Token verification functions
   - Token revocation functions

3. **`src/middlewares/authenticate.js`**
   - JWT verification middleware
   - Protects routes

4. **`src/controllers/auth.controllers.js`**
   - Updated login to use new JWT utils
   - Added refresh token endpoint
   - Updated logout to revoke tokens

5. **`src/routes/auth.routes.js`**
   - Added `/refresh` route
   - Using new authenticate middleware

---

## Frontend Implementation

### File Created:

**`frontend/src/utils/axiosInstance.js`**

Axios instance with automatic token refresh:

```javascript
import axiosInstance from './utils/axiosInstance';

// Use instead of regular axios
const response = await axiosInstance.get('/api/v1/auth/me');
```

**Features:**
- Automatically adds access token to requests
- Intercepts 401 errors
- Refreshes token automatically
- Retries failed requests
- Queues requests during refresh
- Redirects to login if refresh fails

---

## Usage Examples

### Frontend Login Flow

```javascript
// After Google OAuth callback
const urlParams = new URLSearchParams(window.location.search);
const accessToken = urlParams.get('token');

if (accessToken) {
  localStorage.setItem('accessToken', accessToken);
  // Refresh token is already in cookie
  window.location.href = '/dashboard';
}
```

### Making Authenticated Requests

```javascript
import axiosInstance from './utils/axiosInstance';

// Automatic token handling
const getProfile = async () => {
  try {
    const response = await axiosInstance.get('/api/v1/auth/me');
    console.log(response.data);
  } catch (error) {
    console.error('Error:', error);
  }
};
```

### Logout

```javascript
import axiosInstance from './utils/axiosInstance';

const logout = async () => {
  try {
    await axiosInstance.post('/api/v1/auth/logout');
    localStorage.removeItem('accessToken');
    window.location.href = '/login';
  } catch (error) {
    console.error('Logout error:', error);
  }
};
```

---

## Security Features

✅ **Token Rotation:** Old refresh token revoked when new one issued
✅ **HTTP-Only Cookies:** Refresh token not accessible via JavaScript
✅ **Secure Flag:** Cookies only sent over HTTPS in production
✅ **SameSite:** CSRF protection
✅ **Database Storage:** Refresh tokens stored and validated
✅ **Auto-Expiry:** MongoDB TTL index removes expired tokens
✅ **Short-Lived Access:** 15-minute access token expiry
✅ **Revocation:** Logout invalidates all user tokens

---

## Environment Variables Required

Add to `.env`:

```env
JWT_SECRET=your_access_token_secret_here
JWT_REFRESH_SECRET=your_refresh_token_secret_here
```

**Generate secure secrets:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## Testing

### 1. Test Login
```bash
# Visit in browser
http://localhost:3000/api/v1/auth/google
```

### 2. Test Protected Route
```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  http://localhost:3000/api/v1/auth/me
```

### 3. Test Token Refresh
```bash
curl -X POST \
  -H "Cookie: refreshToken=YOUR_REFRESH_TOKEN" \
  http://localhost:3000/api/v1/auth/refresh
```

### 4. Test Logout
```bash
curl -X POST \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Cookie: refreshToken=YOUR_REFRESH_TOKEN" \
  http://localhost:3000/api/v1/auth/logout
```

---

## Migration Notes

**Existing users:** No migration needed. New token system works alongside existing Google OAuth.

**Breaking changes:** None. Backward compatible with existing auth flow.

---

## Troubleshooting

### Access token expired
- Automatic: Axios interceptor refreshes it
- Manual: Call `/api/v1/auth/refresh`

### Refresh token expired
- User must login again
- Redirected to `/login` automatically

### Token not found in cookie
- Check `withCredentials: true` in Axios
- Verify cookie settings in browser

### 401 Unauthorized
- Check token in localStorage
- Verify Authorization header format
- Check token expiry

---

## Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use HTTPS
- [ ] Secure JWT secrets (64+ characters)
- [ ] Enable secure cookie flag
- [ ] Set proper CORS origins
- [ ] Monitor token refresh rate
- [ ] Set up token cleanup job
- [ ] Add rate limiting on refresh endpoint

---

## Summary

✅ **Access Token:** 15min, localStorage, API auth
✅ **Refresh Token:** 7 days, HTTP-only cookie + DB
✅ **Auto-Refresh:** Axios interceptor handles it
✅ **Token Rotation:** Security best practice
✅ **Secure:** HTTP-only, secure, SameSite cookies
✅ **Revocation:** Logout invalidates all tokens

# Token Refresh Flow - Complete Fix

## Problem Statement
After the access token expires, users were getting logged out instead of being seamlessly re-authenticated using the refresh token. The system had token refresh mechanisms but they weren't properly integrated.

## Issues Fixed

### 1. **Frontend API Interceptor - Hardcoded URL**
**Problem:** The refresh token endpoint was using hardcoded `http://localhost:3000`
```javascript
// BEFORE (Wrong)
const response = await axios.post(
  'http://localhost:3000/api/v1/auth/refresh',
  {},
  { withCredentials: true }
);
```

**Solution:** Use `API_BASE_URL` for consistency
```javascript
// AFTER (Correct)
const response = await axios.post(
  `${API_BASE_URL}/api/v1/auth/refresh`,
  {},
  { withCredentials: true }
);
```

### 2. **AuthContext Not Updated on Token Refresh**
**Problem:** After the API interceptor refreshed the token, the AuthContext wasn't notified
**Solution:** Added event listeners for `tokenRefreshed` and `logoutRequired` events
```javascript
useEffect(() => {
  const handleTokenRefreshed = (event) => {
    const { token } = event.detail;
    if (user) {
      setUser({ ...user, token });
    }
  };

  const handleLogoutRequired = () => {
    setUser(null);
    localStorage.removeItem('token');
  };

  window.addEventListener('tokenRefreshed', handleTokenRefreshed);
  window.addEventListener('logoutRequired', handleLogoutRequired);

  return () => {
    window.removeEventListener('tokenRefreshed', handleTokenRefreshed);
    window.removeEventListener('logoutRequired', handleLogoutRequired);
  };
}, [user]);
```

### 3. **Backend Authenticate Middleware - No Auto-Refresh**
**Problem:** When token was expired, the middleware returned 401 without allowing refresh
**Solution:** Enhanced middleware to automatically refresh expired tokens
```javascript
try {
  const decoded = verifyAccessToken(token);
  req.userId = decoded.userId;
  next();
} catch (tokenError) {
  if (tokenError.message.includes('expired')) {
    // Attempt to refresh using refresh token from cookies
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      const refreshDecoded = await verifyRefreshToken(refreshToken);
      // Generate new tokens and continue
      const newAccessToken = generateAccessToken(refreshDecoded.userId);
      res.set('X-New-Access-Token', newAccessToken);
      req.userId = refreshDecoded.userId;
      next();
    }
  }
}
```

### 4. **JWT Utils Error Messages**
**Problem:** Couldn't distinguish between expired and invalid tokens
**Solution:** Improved error handling in jwtUtils
```javascript
export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token expired');  // Clear message for expiry
    }
    throw new Error('Invalid access token');  // Clear message for invalid
  }
};
```

### 5. **Frontend Handling Backend Auto-Refresh**
**Problem:** Frontend didn't know if backend auto-refreshed the token
**Solution:** Added response interceptor to check for `X-New-Access-Token` header
```javascript
api.interceptors.response.use(
  (response) => {
    const newAccessToken = response.headers['x-new-access-token'];
    if (newAccessToken) {
      localStorage.setItem('token', newAccessToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
      window.dispatchEvent(new CustomEvent('tokenRefreshed', { detail: { token: newAccessToken } }));
    }
    return response;
  },
  // ... error handling
);
```

## Complete Token Refresh Flow

### Scenario 1: Access Token Expires (Happy Path)
```
1. User makes API request with expired access token
   ↓
2. Backend authenticate middleware receives request
   ↓
3. verifyAccessToken() throws "Token expired"
   ↓
4. Middleware catches error and checks for refresh token in cookies
   ↓
5. Middleware verifies refresh token (valid)
   ↓
6. Middleware generates new access token
   ↓
7. Middleware sets X-New-Access-Token in response header
   ↓
8. Request continues and succeeds
   ↓
9. Frontend response interceptor detects X-New-Access-Token header
   ↓
10. Frontend updates localStorage with new token
   ↓
11. Frontend dispatches tokenRefreshed event
   ↓
12. AuthContext listener updates user state
   ↓
13. User stays authenticated - seamless experience!
```

### Scenario 2: Refresh Token Expires or Invalid
```
1. User makes API request with expired access token
   ↓
2. Backend middleware tries to refresh but refresh token is invalid/expired
   ↓
3. Backend returns 401 with code: 'REFRESH_TOKEN_FAILED'
   ↓
4. Frontend response interceptor catches 401
   ↓
5. Frontend calls POST /api/v1/auth/refresh endpoint
   ↓
6. Refresh endpoint also fails (no valid refresh token)
   ↓
7. Frontend removes token from localStorage
   ↓
8. Frontend dispatches logoutRequired event
   ↓
9. AuthContext listener clears user state
   ↓
10. User redirected to login page
```

## Key Components Modified

### Backend Files
- **`src/middlewares/authenticate.js`**: Enhanced with token refresh logic
- **`src/utils/jwtUtils.js`**: Improved error messages for expired tokens
- **`src/routes/auth.routes.js`**: Already had refresh endpoint

### Frontend Files
- **`frontend/src/api/index.js`**: 
  - Fixed hardcoded URL to use API_BASE_URL
  - Added response interceptor for X-New-Access-Token header
  - Added custom events for token refresh
  
- **`frontend/src/contexts/AuthContext.jsx`**:
  - Added event listeners for tokenRefreshed
  - Added event listener for logoutRequired
  - Properly updates user state on token refresh

## Testing the Flow

### 1. Test Auto-Refresh (Backend Refresh)
```bash
# Set access token expiry to very short (1m currently)
# Make authenticated request just before expiry
# Token will be automatically refreshed by backend
# Check browser console for "X-New-Access-Token" in response
```

### 2. Test Manual Refresh (Frontend Refresh)
```bash
# Manually delete the refresh token cookie
# Make API request with expired access token
# Frontend should catch 401, try to refresh
# Should fail and redirect to login
```

### 3. Monitor Token Flow
```javascript
// In browser console:
localStorage.getItem('token')  // Check current token
document.cookie              // Check for refreshToken cookie
```

## Configuration Notes

### Token Expiry Times
- **Access Token**: `'1m'` (1 minute) - in `src/utils/jwtUtils.js`
- **Refresh Token**: `'7d'` (7 days) - in `src/utils/jwtUtils.js`

For production, adjust these values:
```javascript
const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY = '30d'; // 30 days
```

### Environment Variables Required
```
JWT_SECRET=your_secret_key
JWT_REFRESH_SECRET=your_refresh_secret_key
FRONTEND_URL=http://localhost:5173  # or your frontend URL
NODE_ENV=development  # or production
```

## Security Best Practices Implemented

✅ **Refresh token stored in httpOnly cookie** - Cannot be accessed by JavaScript
✅ **Token rotation on refresh** - Old refresh token revoked after use
✅ **CSRF protection** - sameSite: 'Strict' on cookies
✅ **Secure flag in production** - Cookies only sent over HTTPS
✅ **Clear error messages** - Different codes for different failure scenarios
✅ **Request queuing** - Prevents race conditions during token refresh
✅ **Automatic logout on refresh failure** - User knows session is invalid

## Troubleshooting

### Issue: User still gets logged out
**Check:**
1. Are cookies being set? `document.cookie` should show `refreshToken=...`
2. Is `withCredentials: true` in axios config?
3. Is backend CORS configured to accept credentials?

### Issue: Token not refreshing on 401
**Check:**
1. Check browser console for errors
2. Verify refresh token cookie exists
3. Check backend logs for authenticate middleware errors

### Issue: Infinite refresh loop
**Check:**
1. Verify `window.location.pathname !== '/login'` prevents redirect on login page
2. Check that refresh token in cookie is valid
3. Verify token expiry times are configured

## Summary
The token refresh flow is now fully integrated across:
- ✅ Backend automatic refresh on expired token
- ✅ Frontend handling of auto-refresh via response header
- ✅ Frontend fallback refresh via dedicated endpoint
- ✅ AuthContext updates on token changes
- ✅ Proper event communication between systems
- ✅ Clear error handling and logging

Users will now experience seamless authentication without unexpected logouts!

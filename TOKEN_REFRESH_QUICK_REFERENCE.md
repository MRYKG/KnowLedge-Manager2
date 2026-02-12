# Quick Reference: Token Refresh Flow Changes

## Files Modified Summary

| File | Change | Impact |
|------|--------|--------|
| `frontend/src/api/index.js` | Fixed hardcoded URL + Added token refresh event + Auto-detect backend refresh | Frontend properly refreshes tokens |
| `frontend/src/contexts/AuthContext.jsx` | Added event listeners for token refresh | Auth state updates with new token |
| `src/middlewares/authenticate.js` | Added auto-refresh logic for expired tokens | Backend auto-refreshes without frontend involvement |
| `src/utils/jwtUtils.js` | Improved error messages for expired tokens | Backend can distinguish expired vs invalid |

## Two-Level Token Refresh Strategy

### Level 1: Backend Auto-Refresh (Faster)
When user makes request with expired access token:
- Backend middleware detects expiry
- Backend uses refresh token from httpOnly cookie
- Backend generates new access token
- Backend sends it in `X-New-Access-Token` header
- Request continues without extra roundtrip
- User experiences no interruption

### Level 2: Frontend Manual Refresh (Fallback)
If backend auto-refresh fails or returns 401:
- Frontend response interceptor catches 401
- Frontend calls `/api/v1/auth/refresh` endpoint
- Refresh endpoint uses refresh token from cookie
- If successful, new token is used
- If fails, user is logged out

## API Flow Diagram

```
Client Request with Access Token
         |
         v
[Backend Authenticate Middleware]
         |
    _____|_____
    |         |
    v         v
[Valid]   [Expired]
    |         |
    |         v
    |    [Has Refresh Token?]
    |         |
    |    _____|_____
    |    |         |
    |    v         v
    |  [Yes]     [No]
    |    |        |
    |    v        v
    | [Refresh]  [401 Error]
    |    |        |
    |    v        v
    | [New Token] [Frontend catches
    |    |         401]
    |    v        |
    | [Response   v
    |  Header:  [Call /refresh
    |  X-New-   endpoint]
    |  Access-    |
    |  Token]     v
    |    |   [Retry with
    |    |    new token]
    |    |        |
    |    v        v
    |___ Successful Response ___
         |
         v
      [Continue]
```

## Key Code Sections

### 1. Backend Auto-Refresh
```javascript
// src/middlewares/authenticate.js
if (tokenError.message.includes('expired')) {
  const refreshToken = req.cookies?.refreshToken;
  if (refreshToken) {
    const refreshDecoded = await verifyRefreshToken(refreshToken);
    const newAccessToken = generateAccessToken(refreshDecoded.userId);
    res.set('X-New-Access-Token', newAccessToken);  // Send in header
    req.userId = refreshDecoded.userId;
    next();
  }
}
```

### 2. Frontend Detect Backend Refresh
```javascript
// frontend/src/api/index.js
api.interceptors.response.use(
  (response) => {
    const newAccessToken = response.headers['x-new-access-token'];
    if (newAccessToken) {
      localStorage.setItem('token', newAccessToken);
      window.dispatchEvent(new CustomEvent('tokenRefreshed', ...));
    }
    return response;
  }
);
```

### 3. AuthContext Update
```javascript
// frontend/src/contexts/AuthContext.jsx
useEffect(() => {
  const handleTokenRefreshed = (event) => {
    if (user) {
      setUser({ ...user, token: event.detail.token });
    }
  };
  
  window.addEventListener('tokenRefreshed', handleTokenRefreshed);
  return () => window.removeEventListener('tokenRefreshed', handleTokenRefreshed);
}, [user]);
```

## Testing Checklist

- [ ] Request made with expired token gets auto-refreshed
- [ ] No 401 error visible to user in happy path
- [ ] AuthContext updates with new token
- [ ] localStorage has updated token
- [ ] Refresh token cookie is present (`document.cookie`)
- [ ] Failed refresh redirects to login
- [ ] No infinite redirect loops
- [ ] Multiple simultaneous requests handled correctly

## Environment Setup

Ensure these env variables are set:

**Backend (.env)**
```
JWT_SECRET=your_secret_key
JWT_REFRESH_SECRET=your_refresh_secret_key
NODE_ENV=production  # or development
FRONTEND_URL=http://localhost:5173
```

**Frontend (.env.local)**
```
VITE_API_URL=http://localhost:3000
```

## Token Lifespan

| Token | Expiry | Storage | Secure |
|-------|--------|---------|--------|
| Access | 1m | localStorage | No, but short-lived |
| Refresh | 7d | httpOnly cookie | Yes, protected |

## Success Indicators

✅ After token expires, API calls still work
✅ No unexpected logout
✅ No manual login required
✅ New token in localStorage after refresh
✅ AuthContext updates automatically
✅ Refresh token cookie persists
✅ Browser console shows smooth flow in developer tools

---

**Last Updated:** February 11, 2026
**Status:** ✅ Complete Implementation

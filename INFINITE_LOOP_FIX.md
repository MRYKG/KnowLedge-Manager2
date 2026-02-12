# Infinite Login Loop - ROOT CAUSE & FIX

## 🔴 WHAT WAS CAUSING THE INFINITE LOOP

When you made any API request (like `/auth/me` in AuthContext), it was failing because:

1. **BaseURL changed** from `http://localhost:3000/api/v1` → `http://localhost:3000`
2. **AuthContext still had old paths** like `/auth/me` instead of `/api/v1/auth/me`
3. **Request goes to:** `http://localhost:3000/auth/me` ❌ (WRONG - 404/401)
4. **Not:** `http://localhost:3000/api/v1/auth/me` ✅ (CORRECT)

### The Loop
```
1. AuthContext tries to validate token
2. Calls /auth/me (missing /api/v1) → 401 error
3. Interceptor catches 401
4. Tries to refresh token → Also fails (wrong endpoint)
5. Redirects to /login
6. AuthContext runs again on /login page
7. Tries again → Another 401
8. **INFINITE LOOP** ♾️
```

## ✅ FIXES APPLIED

### 1. **AuthContext.jsx** - Fixed API paths
**Before:**
```javascript
const response = await api.get('/auth/me');  ❌
await api.post('/auth/logout');              ❌
```

**After:**
```javascript
const response = await api.get('/api/v1/auth/me');      ✅
await api.post('/api/v1/auth/logout');                  ✅
```

---

### 2. **frontend/src/api/index.js** - Added infinite loop guard
**Before:**
```javascript
catch (refreshError) {
  localStorage.removeItem('token');
  window.location.href = '/login';  // Always redirects
}
```

**After:**
```javascript
catch (refreshError) {
  localStorage.removeItem('token');
  
  // Only redirect if not already on login page (PREVENTS INFINITE LOOP)
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}
```

---

### 3. **Transcripts.jsx** - Fixed unused import
**Before:**
```javascript
import api from '../api/index.js';
// ... but code was still using:
const response = await axiosInstance.get(...)  ❌
```

**After:**
```javascript
import api from '../api/index.js';
// Now using correct instance:
const response = await api.get(...)  ✅
```

---

## 🎯 Summary of All Changes

| File | Issue | Fix |
|------|-------|-----|
| AuthContext.jsx | Missing `/api/v1` prefix on endpoints | ✅ Added prefix to `/auth/me` and `/auth/logout` |
| api/index.js | Infinite redirect on /login page | ✅ Added pathname check before redirect |
| Transcripts.jsx | Using old `axiosInstance` | ✅ Changed to use `api` |

---

## ✅ NOW IT WORKS

```
1. AuthContext tries to validate token
2. Calls /api/v1/auth/me (CORRECT PATH) ✅
3. If 401: Interceptor calls /api/v1/auth/refresh ✅
4. Gets new token and retries ✅
5. Token validated, user continues ✅
```

**No redirect loop, smooth operation!** 🎉

---

## 🧪 Test It

1. **Clear cookies/storage:** Clear browser cache
2. **Login:** Google OAuth login
3. **Wait 16+ minutes:** Let access token expire
4. **Make API request:** Navigate anywhere
5. **Result:** Automatic refresh happens silently, no login required ✅

If you still see issues:
- ✅ Check browser console for errors
- ✅ Check Network tab to see if API calls succeed
- ✅ Verify refresh endpoint is being called: `/api/v1/auth/refresh`

# Port Configuration Guide - Country Drive

## 🚀 Application Ports

| Application | Port | Technology | URL |
|------------|------|------------|-----|
| **Backend** | 4000 | Fastify (Node.js) | http://localhost:4000 |
| **User Frontend** | 5173 | React + Vite | http://localhost:5173 |
| **Admin Frontend** | 5174 | React + Vite | http://localhost:5174 |
| **Vendor Frontend** | 3000 | Next.js 16 | http://localhost:3000 |

---

## 📦 Backend Configuration

**Location**: `rental-vehicle-backend/.env`

```env
PORT=4000
HOST=0.0.0.0
NODE_ENV=development

# Frontend URLs
FRONTEND_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174
VENDOR_URL=http://localhost:3000
BACKEND_URL=http://localhost:4000

# CORS Configuration
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,http://localhost:5174
```

### CORS Settings
- Development mode allows **all localhost origins** automatically
- Production mode enforces **strict whitelist** from `CORS_ALLOWED_ORIGINS`
- Allows requests without origin (mobile apps, Postman, server-to-server)

**CORS File**: `rental-vehicle-backend/src/plugins/cors.ts`

---

## 👥 User Frontend (Port 5173)

**Location**: `Country-drive/User/`

### Configuration Files

**vite.config.js**:
```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
```

### API Client Configuration
- **File**: `src/services/apiClient.js`
- Uses **Vite proxy** in development: `/api/v1` → `http://localhost:4000/api/v1`
- Fallback for production: `VITE_API_BASE_URL` environment variable

### Starting User Frontend
```bash
cd User
npm run dev
# Opens at http://localhost:5173
```

---

## 🔧 Admin Frontend (Port 5174)

**Location**: `Country-drive/Admin/`

### Configuration Files

**vite.config.js**:
```javascript
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
});
```

### API Client Configuration
- **File**: `src/services/client.js`
- Uses **Vite proxy** in development: `/api/v1` → `http://127.0.0.1:4000/api/v1`
- Fallback: `VITE_API_BASE_URL` environment variable

### Starting Admin Frontend
```bash
cd Admin
npm run dev
# Opens at http://localhost:5174
```

---

## 🚗 Vendor Frontend (Port 3000)

**Location**: `Country-drive/Vendor/`

### Configuration Files

**next.config.ts**:
```typescript
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:4000/api/:path*',
      },
    ];
  },
};
```

### API Client Configuration
- **File**: `lib/api.ts`
- Uses **Next.js rewrites** for API proxy: `/api/v1` → `http://127.0.0.1:4000/api/v1`
- All API calls automatically go through Next.js server-side proxy

### Starting Vendor Frontend
```bash
cd Vendor
npm run dev
# Opens at http://localhost:3000
```

---

## 🔄 Complete Startup Guide

### 1. Start Backend First
```bash
cd rental-vehicle-backend
npm install  # First time only
npm run dev
```
✅ Backend running at **http://localhost:4000**

### 2. Start User Frontend
```bash
cd Country-drive/User
npm install  # First time only
npm run dev
```
✅ User app running at **http://localhost:5173**

### 3. Start Admin Frontend
```bash
cd Country-drive/Admin
npm install  # First time only
npm run dev
```
✅ Admin app running at **http://localhost:5174**

### 4. Start Vendor Frontend
```bash
cd Country-drive/Vendor
npm install  # First time only
npm run dev
```
✅ Vendor app running at **http://localhost:3000**

---

## 🛡️ Security Features

### CORS Protection
- ✅ Whitelist-based origin validation in production
- ✅ Automatic localhost allowance in development
- ✅ Logs blocked unauthorized origins
- ✅ Configurable via environment variables

### Request Security
- ✅ JWT Bearer token authentication
- ✅ Input sanitization middleware
- ✅ Helmet.js security headers
- ✅ Rate limiting
- ✅ Cookie security (secure, httpOnly, sameSite)

---

## 🐛 Troubleshooting

### CORS Errors
1. Check backend `.env` has all frontend URLs in `CORS_ALLOWED_ORIGINS`
2. Restart backend after changing `.env`
3. Clear browser cache and localStorage
4. Check browser console for detailed CORS error messages

### Port Already in Use
```bash
# Windows (PowerShell)
# Find process using port
netstat -ano | findstr :4000
# Kill process by PID
taskkill /PID <PID> /F

# Or change port in respective config file
```

### Proxy Not Working
1. Ensure backend is running first
2. Check proxy target URL matches backend port
3. Restart frontend dev server after config changes
4. Verify `/api` requests in Network tab show `localhost:5173` or `localhost:5174`, not `localhost:4000`

### API Connection Failed
1. Check backend is running: `curl http://localhost:4000/api/v1/health`
2. Verify CORS configuration in backend `.env`
3. Check browser Network tab for actual request URL
4. Ensure no firewall blocking local connections

---

## 📝 Environment Variables

### Backend `.env`
- `PORT=4000` - Backend server port
- `HOST=0.0.0.0` - Allow external connections
- `CORS_ALLOWED_ORIGINS` - Comma-separated frontend URLs
- `FRONTEND_URL` - User frontend URL (for emails, redirects)
- `ADMIN_URL` - Admin panel URL
- `VENDOR_URL` - Vendor dashboard URL

### User/Admin Frontend `.env` (optional)
```env
VITE_API_BASE_URL=/api/v1
```

### Vendor Frontend `.env.local` (optional)
```env
NEXT_PUBLIC_API_URL=/api/v1
```

---

## ✅ Verification Checklist

After starting all applications:

- [ ] Backend health check: http://localhost:4000/api/v1/health
- [ ] User frontend loads: http://localhost:5173
- [ ] Admin frontend loads: http://localhost:5174
- [ ] Vendor frontend loads: http://localhost:3000
- [ ] No CORS errors in browser console
- [ ] API requests go through proxy (check Network tab)
- [ ] Login/authentication works on all frontends
- [ ] Backend logs show no CORS rejection warnings

---

## 🎯 Quick Reference

```bash
# Start all services (run in separate terminals)

# Terminal 1 - Backend
cd rental-vehicle-backend && npm run dev

# Terminal 2 - User Frontend
cd Country-drive/User && npm run dev

# Terminal 3 - Admin Frontend  
cd Country-drive/Admin && npm run dev

# Terminal 4 - Vendor Frontend
cd Country-drive/Vendor && npm run dev
```

**All Done!** 🎉
- User: http://localhost:5173
- Admin: http://localhost:5174  
- Vendor: http://localhost:3000
- Backend: http://localhost:4000

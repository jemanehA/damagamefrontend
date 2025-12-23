# Frontend Setup & Testing Guide

## Quick Start

1. **Install Dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm start
   ```

3. **Run on Device/Emulator**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app on your phone

## Configuration

### API Endpoint
Update `src/config/api.ts` if your backend is running on a different URL:
```typescript
baseURL: __DEV__ 
  ? 'http://YOUR_IP:3000'  // For physical device testing
  : 'https://api.damagames.com',
```

**Important for Physical Device Testing:**
- Replace `localhost` with your computer's IP address
- Ensure phone and computer are on same WiFi network
- Example: `http://192.168.1.100:3000`

### Fonts (Optional)
To use Figtree font:
1. Download Figtree font files from [Google Fonts](https://fonts.google.com/specimen/Figtree)
2. Place files in `assets/fonts/`:
   - Figtree-Regular.ttf
   - Figtree-Medium.ttf
   - Figtree-SemiBold.ttf
   - Figtree-Bold.ttf
3. Uncomment font loading code in `App.tsx`

## Current Status

✅ **Completed:**
- Project initialization
- Navigation setup
- Authentication flow (Phone login, OTP verify)
- Theme configuration
- API service layer
- State management (Zustand)
- Home screen
- Basic UI components

⏳ **To Be Completed:**
- Game screen UI
- Bluetooth multiplayer implementation
- Online multiplayer (WebSocket) implementation
- Transport layer abstraction
- Full profile screen features

## Testing Authentication

1. Start backend server (port 3000)
2. Start frontend: `npm start`
3. Enter phone number (e.g., `251912345678`)
4. Check backend console for OTP code
5. Enter OTP code to login

## Troubleshooting

**Metro bundler issues:**
```bash
npm start -- --reset-cache
```

**Android Bluetooth permissions:**
- Ensure location permissions are granted
- Check `app.json` for permission configuration

**Network errors:**
- Verify backend is running
- Check API URL in `src/config/api.ts`
- For physical devices, use IP address not localhost



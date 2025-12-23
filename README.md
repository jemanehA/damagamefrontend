# Frontend - Ethiopian Dama Gaming Platform

React Native + TypeScript mobile app.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure API endpoint in `src/config/api.ts` if needed

3. Start the development server:
```bash
npm start
```

4. Run on device/emulator:
- iOS: `npm run ios`
- Android: `npm run android`
- Web: `npm run web`

## Project Structure

```
src/
├── screens/        # Screen components
├── components/     # Reusable UI components
├── navigation/     # Navigation configuration
├── services/       # API services
├── store/          # State management (Zustand)
├── transports/     # Bluetooth & WebSocket transport layer
├── config/         # Theme, API config
└── types/          # TypeScript types
```

## Notes

- Make sure backend server is running on port 3000
- For Android Bluetooth, ensure location permissions are granted
- Font files need to be added to `assets/fonts/` directory (Figtree family)



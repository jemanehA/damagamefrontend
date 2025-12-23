export const API_CONFIG = {
  baseURL: __DEV__ 
    ? 'http://localhost:3000' 
    : 'https://api.damagames.com',
  timeout: 10000,
  endpoints: {
    auth: {
      register: '/auth/register',
      login: '/auth/login',
      requestOTP: '/auth/request-otp',
      verifyOTP: '/auth/verify-otp',
      refresh: '/auth/refresh',
      logout: '/auth/logout',
    },
    matches: {
      create: '/matches/create',
      join: (id: string) => `/matches/${id}/join`,
      get: (id: string) => `/matches/${id}`,
      joinByCode: '/matches/join-by-code',
      find: '/matches/find',
      available: (type: string) => `/matches/available?type=${type}`,
      joinRequests: (matchId: string) => `/matches/${matchId}/join-requests`,
      approveJoinRequest: (joinRequestId: string) => `/matches/join-requests/${joinRequestId}/approve`,
      rejectJoinRequest: (joinRequestId: string) => `/matches/join-requests/${joinRequestId}/reject`,
    },
    users: {
      me: '/users/me',
      update: '/users/me',
      stats: '/users/stats',
    },
  },
  wsURL: __DEV__
    ? 'http://localhost:3000'
    : 'https://api.damagames.com',
};


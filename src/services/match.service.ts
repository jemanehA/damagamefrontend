import { api } from './api';
import { API_CONFIG } from '../config/api';
import { Match, MatchType } from '../types';

export const matchService = {
  async createMatch(type: MatchType, inviteCode?: string): Promise<Match> {
    const response = await api.post<Match>(API_CONFIG.endpoints.matches.create, {
      type,
      inviteCode,
    });
    return response.data;
  },

  async joinMatch(matchId: string): Promise<Match> {
    const response = await api.post<Match>(
      API_CONFIG.endpoints.matches.join(matchId)
    );
    return response.data;
  },

  async joinMatchByCode(inviteCode: string): Promise<{ message: string; joinRequest: any; match: Match }> {
    const response = await api.post<{ message: string; joinRequest: any; match: Match }>(
      API_CONFIG.endpoints.matches.joinByCode,
      { inviteCode }
    );
    return response.data;
  },

  async getJoinRequests(matchId: string): Promise<any[]> {
    const response = await api.get<any[]>(
      API_CONFIG.endpoints.matches.joinRequests(matchId)
    );
    return response.data;
  },

  async approveJoinRequest(joinRequestId: string): Promise<Match> {
    const response = await api.post<Match>(
      API_CONFIG.endpoints.matches.approveJoinRequest(joinRequestId)
    );
    return response.data;
  },

  async rejectJoinRequest(joinRequestId: string): Promise<void> {
    await api.post(API_CONFIG.endpoints.matches.rejectJoinRequest(joinRequestId));
  },

  async findRandomMatch(type: MatchType): Promise<Match> {
    const response = await api.post<Match>(API_CONFIG.endpoints.matches.find, {
      type,
    });
    return response.data;
  },

  async listAvailableMatches(type: MatchType): Promise<Match[]> {
    const response = await api.get<Match[]>(API_CONFIG.endpoints.matches.available(type));
    return response.data;
  },

  async getMatch(matchId: string): Promise<Match> {
    const response = await api.get<Match>(API_CONFIG.endpoints.matches.get(matchId));
    return response.data;
  },
};


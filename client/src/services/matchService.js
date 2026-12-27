import api from "./api";
export const matchService = {
  async getMatches() { const { data } = await api.get("/api/matches"); return data.matches || []; },
  async getMatch(id) { const { data } = await api.get(`/api/matches/${id}`); return data.match; },
  async getBalls(id, since = 0) { const { data } = await api.get(`/api/matches/${id}/balls`, { params: { since } }); return data.balls || []; },
  async simulateMatch(id) { const { data } = await api.post(`/api/matches/${id}/simulate`); return data.ball; },
  async getLeaderboard(id) { const { data } = await api.get(`/api/matches/${id}/leaderboard`); return data.leaderboard || []; },
  async ask(id, question) { const { data } = await api.post(`/api/matches/${id}/ask`, { question }); return data.answer; }
};

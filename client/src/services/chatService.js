import api from "./api";
export const chatService = {
  async getMessages(id) { const { data } = await api.get(`/api/matches/${id}/chat`); return data.messages || []; },
  async sendMessage(id, text) { const { data } = await api.post(`/api/matches/${id}/chat`, { text }); return data.chat; }
};

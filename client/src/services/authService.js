import api from "./api";
export const authService = {
  async signup(payload) { const { data } = await api.post("/api/auth/signup", payload); return data; },
  async login(payload) { const { data } = await api.post("/api/auth/login", payload); return data; }
};

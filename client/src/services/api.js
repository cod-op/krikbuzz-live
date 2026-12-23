import axios from "axios";
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||"http://localhost:5000/api",timeout:10000});
api.interceptors.request.use(c=>{const t=localStorage.getItem("krikbuzz_token");if(t)c.headers.Authorization=`Bearer ${t}`;return c});
export const authApi={signup:p=>api.post("/auth/signup",p),login:p=>api.post("/auth/login",p)};
export const matchApi={balls:(id,since=0)=>api.get(`/matches/${id}/balls`,{params:{since}}),ask:(id,p)=>api.post(`/matches/${id}/ask`,p),predict:(id,p)=>api.post(`/matches/${id}/predictions`,p),leaderboard:id=>api.get(`/matches/${id}/leaderboard`),chat:(id,p)=>api.post(`/matches/${id}/chat`,p)};
export default api;

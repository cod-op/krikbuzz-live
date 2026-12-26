import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  timeout: 12000,
  headers: { "Content-Type": "application/json" }
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("krikbuzz_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      localStorage.removeItem("krikbuzz_token");
      localStorage.removeItem("krikbuzz_user");
      window.dispatchEvent(new Event("krikbuzz:logout"));
    }
    return Promise.reject(error);
  }
);
export function getErrorMessage(error) {
  return error?.response?.data?.message || error?.message || "Something went wrong. Please try again.";
}
export default api;

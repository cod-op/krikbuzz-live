import api from "./api";
export async function submitPrediction(id, prediction) {
  const { data } = await api.post(`/api/matches/${id}/predictions`, prediction);
  return data;
}

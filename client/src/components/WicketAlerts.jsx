import { useState } from "react";
import { Bell } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";

const toBytes = (key) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export default function WicketAlerts() {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  async function enable() {
    try {
      if (!user) throw new Error("Log in to turn on wicket alerts.");
      if (!("PushManager" in window)) throw new Error("This browser has no push support. On iPhone, add the app to the Home Screen first.");
      const { data } = await api.get("/api/push/key");
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Allow notifications in browser settings.");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(data.key) });
      await api.post("/api/push/subscribe", subscription.toJSON());
      setMessage("Wicket alerts are on.");
    } catch (error) { setMessage(getErrorMessage(error)); }
  }
  return <section className="panel"><button className="button button-secondary full" onClick={enable}><Bell size={15}/> Turn on wicket alerts</button><p className="form-note" role="status">{message}</p></section>;
}

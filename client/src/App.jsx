import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Match from "./pages/Match";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";
import { useAuth } from "./hooks/useAuth";

function Protected({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}
export default function App() {
  return <div className="app-shell"><Navbar /><main className="main-wrap"><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/match/:id" element={<Match />} />
    <Route path="/login" element={<Login />} />
    <Route path="/signup" element={<Signup />} />
    <Route path="/profile" element={<Protected><Profile /></Protected>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></main><footer className="site-footer"><span>© {new Date().getFullYear()} Krikbuzz Live</span><span>Every ball. Every fan. In real time.</span></footer></div>;
}

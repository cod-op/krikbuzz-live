import {Routes,Route,Navigate,Link} from "react-router-dom";
import {Activity} from "lucide-react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Match from "./pages/Match";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";
function Footer(){return <footer className="border-t border-white/[.07] bg-[#070b13]"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center"><Link to="/" className="flex items-center gap-2"><Activity size={18} className="text-green-400"/><b className="display-font">krik<span className="text-green-400">buzz</span></b></Link><p className="text-[10px] text-slate-600">© {new Date().getFullYear()} Krikbuzz Live. Built for every cricket fan.</p><span className="text-[10px] text-slate-600">Live cricket · AI insights · Fan community</span></div></footer>}
export default function App(){return <div className="min-h-screen"><Navbar/><Routes><Route path="/" element={<Home/>}/><Route path="/match/:id" element={<Match/>}/><Route path="/login" element={<Login/>}/><Route path="/signup" element={<Signup/>}/><Route path="/profile" element={<Profile/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes><Footer/></div>}

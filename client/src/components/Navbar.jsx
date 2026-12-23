import {useState} from "react";
import {Link,NavLink,useNavigate} from "react-router-dom";
import {Activity,Menu,X,LogOut} from "lucide-react";
import {useAuth} from "../context/AuthContext";
export default function Navbar(){
 const [open,setOpen]=useState(false);const {user,logout}=useAuth();const nav=useNavigate();
 const signout=()=>{logout();setOpen(false);nav("/")};
 const links=<><NavLink onClick={()=>setOpen(false)} to="/" className={({isActive})=>`text-sm font-semibold ${isActive?"text-white":"text-slate-400 hover:text-white"}`}>Discover</NavLink><NavLink onClick={()=>setOpen(false)} to="/match/demo" className="text-sm font-semibold text-slate-400 hover:text-white">Live Centre</NavLink><a onClick={()=>setOpen(false)} href="/#features" className="text-sm font-semibold text-slate-400 hover:text-white">Features</a></>;
 return <header className="sticky top-0 z-50 border-b border-white/[.07] bg-[#080d18]/90 backdrop-blur-xl"><div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5">
 <Link to="/" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-green-400 text-slate-950"><Activity size={22}/></span><span><b className="display-font text-xl">krik<span className="text-green-400">buzz</span></b><small className="block -mt-1 text-[9px] uppercase tracking-[.2em] text-slate-500">Cricket, in real time</small></span></Link>
 <nav className="hidden items-center gap-9 md:flex">{links}</nav><div className="hidden items-center gap-3 md:flex">{user?<><Link to="/profile" className="btn-secondary text-sm">{user.name}</Link><button onClick={signout} aria-label="Log out" className="text-slate-400"><LogOut size={18}/></button></>:<><Link to="/login" className="text-sm text-slate-300">Log in</Link><Link to="/signup" className="btn-primary rounded-full text-sm">Join the crowd ↗</Link></>}</div>
 <button className="md:hidden text-white" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X/>:<Menu/>}</button></div>
 {open&&<div className="border-t border-white/10 bg-[#0b1321] px-5 py-5 md:hidden"><nav className="flex flex-col gap-5">{links}</nav><div className="mt-5 flex gap-3">{user?<button onClick={signout} className="btn-secondary">Log out</button>:<><Link onClick={()=>setOpen(false)} to="/login" className="btn-secondary flex-1">Log in</Link><Link onClick={()=>setOpen(false)} to="/signup" className="btn-primary flex-1">Sign up</Link></>}</div></div>}</header>
}

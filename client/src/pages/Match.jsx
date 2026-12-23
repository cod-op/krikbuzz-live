import {useEffect,useState} from "react";
import {Link,useParams} from "react-router-dom";
import {ArrowLeft,Wifi,WifiOff,RefreshCw} from "lucide-react";
import Scoreboard from "../components/Scoreboard";
import BallFeed from "../components/BallFeed";
import PredictionCard from "../components/PredictionCard";
import Leaderboard from "../components/Leaderboard";
import FanChat from "../components/FanChat";
import AskMatch from "../components/AskMatch";
import {demoMatch,initialBalls} from "../data/demo";
import {matchApi} from "../services/api";
import {connectMatchSocket} from "../services/socket";
export default function Match(){const {id="demo"}=useParams();const [balls,setBalls]=useState(initialBalls);const [status,setStatus]=useState("connecting");const [match,setMatch]=useState(demoMatch);
 useEffect(()=>{let active=true,socket;const run=async()=>{try{const {data}=await matchApi.balls(id,0);if(active&&data.balls?.length)setBalls(data.balls)}catch{}if(!active)return;socket=connectMatchSocket(id,balls.at(-1)?.seq||0);socket.on("connect",()=>active&&setStatus("connected"));socket.on("disconnect",()=>active&&setStatus("disconnected"));socket.on("connect_error",()=>active&&setStatus("demo"));socket.on("ball",b=>active&&setBalls(old=>old.some(x=>x.seq===b.seq)?old:[...old,b]));};run();return()=>{active=false;socket?.disconnect()}},[id]);
 return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><Link to="/" className="flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ArrowLeft size={15}/> Back to discover</Link><span className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-slate-400">{status==="connected"?<Wifi size={13} className="text-green-400"/>:status==="disconnected"?<WifiOff size={13} className="text-rose-300"/>:<RefreshCw size={12}/>} {status==="connected"?"Live connection":status==="disconnected"?"Reconnecting…":"Demo mode · server pending"}</span></div><p className="text-[10px] font-bold uppercase tracking-widest text-green-400">Match centre / {id}</p><h1 className="display-font mb-5 mt-1 text-3xl font-bold sm:text-4xl">The live game.</h1><Scoreboard match={match}/><div className="mt-7 grid gap-5 lg:grid-cols-[1.15fr_.85fr]"><div className="space-y-5"><BallFeed balls={balls}/><AskMatch/></div><div className="space-y-5"><PredictionCard/><Leaderboard/><FanChat/></div></div><p className="mt-7 rounded-xl border border-white/[.07] bg-slate-900/40 p-4 text-[10px] leading-relaxed text-slate-500">Demo notice: starter score and sample balls are illustrative. Live score, prediction, chat and leaderboard require the backend API and Socket.IO events to be connected.</p></main>}

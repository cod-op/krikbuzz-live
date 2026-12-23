import {io} from "socket.io-client";
export const connectMatchSocket=(matchId="demo",since=0)=>io(import.meta.env.VITE_SOCKET_URL||"http://localhost:5000",{transports:["websocket"],query:{matchId,since:String(since)},reconnection:true});

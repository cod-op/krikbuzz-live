import {createContext,useContext,useState} from "react";
import {authApi} from "../services/api";
const C=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem("krikbuzz_user"))||null}catch{return null}});
 const save=d=>{localStorage.setItem("krikbuzz_token",d.token);localStorage.setItem("krikbuzz_user",JSON.stringify(d.user));setUser(d.user)};
 const login=async p=>{const {data}=await authApi.login(p);save(data)};
 const signup=async p=>{const {data}=await authApi.signup(p);save(data)};
 const logout=()=>{localStorage.removeItem("krikbuzz_token");localStorage.removeItem("krikbuzz_user");setUser(null)};
 return <C.Provider value={{user,login,signup,logout}}>{children}</C.Provider>;
}
export const useAuth=()=>useContext(C);

import { NextRequest, NextResponse } from "next/server";
export const cookieName = "cooper_admin_session";
export class ApiError extends Error {
  constructor(message:string, public status=400){super(message);}
}
export function reply(data:unknown,status=200){
 return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, max-age=0","X-Content-Type-Options":"nosniff"}});
}
export function configured(){
 return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.ADMIN_USER_ID);
}
function config(){
 if(!configured())throw new ApiError("The website database has not been configured yet. Please contact Cooper & Son’s.",503);
 return {url:process.env.SUPABASE_URL!.replace(/\/$/,""),anon:process.env.SUPABASE_ANON_KEY!,service:process.env.SUPABASE_SERVICE_ROLE_KEY!,admin:process.env.ADMIN_USER_ID!};
}
export async function db<T>(path:string,init:RequestInit={}):Promise<T>{
 const {url,service}=config();
 const res=await fetch(url+"/rest/v1/"+path,{...init,headers:{"apikey":service,"Authorization":"Bearer "+service,"Content-Type":"application/json",...init.headers},cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!res.ok){
  console.error("Cooper database operation failed:",res.status);
  throw new ApiError("Unable to connect to the website database. Please try again.",503);
 }
 if(res.status===204)return undefined as T;
 const text=await res.text();
 return (text?JSON.parse(text):undefined) as T;
}
type AuthUser={id:string;email?:string;email_confirmed_at?:string;confirmed_at?:string};
type AuthSession={access_token:string;expires_in:number;user:AuthUser};
async function authRequest(path:string,token?:string,body?:unknown){
 const {url,anon}=config();
 return fetch(url+"/auth/v1/"+path,{method:body===undefined?"GET":"POST",headers:{"apikey":anon,...(token?{"Authorization":"Bearer "+token}:{}),"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:"no-store",signal:AbortSignal.timeout(12000)});
}
function isOwner(user:AuthUser){return user?.id===config().admin && Boolean(user.email && (user.email_confirmed_at||user.confirmed_at));}
export async function signIn(email:string,password:string){
 const res=await authRequest("token?grant_type=password",undefined,{email,password});
 if(!res.ok)throw new ApiError(res.status===429?"Too many attempts. Please try again later.":"Incorrect email or password.",res.status===429?429:401);
 const session=await res.json() as AuthSession;
 if(!session.access_token||!isOwner(session.user))throw new ApiError("Administrator access required.",403);
 return session;
}
export async function requireAdmin(req:NextRequest){
 config();
 const token=req.cookies.get(cookieName)?.value;
 if(!token)throw new ApiError("Please sign in as the administrator.",401);
 const res=await authRequest("user",token);
 if(!res.ok)throw new ApiError("Your session has expired. Please sign in again.",401);
 const user=await res.json() as AuthUser;
 if(!isOwner(user))throw new ApiError("Administrator access required.",403);
 return user;
}
export function ensureJSON(req:NextRequest){
 const origin=req.headers.get("origin");
 if(req.headers.get("sec-fetch-site")==="cross-site")throw new ApiError("Invalid request origin.",403);
 if(origin){
  let supplied:URL; try{supplied=new URL(origin)}catch{throw new ApiError("Invalid request origin.",403)}
  const host=req.headers.get("host")||req.nextUrl.host;
  if(!["http:","https:"].includes(supplied.protocol)||supplied.host.toLowerCase()!==host.toLowerCase())throw new ApiError("Invalid request origin.",403);
 }
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw new ApiError("JSON request required.",415);
}
export function fail(e:unknown){
 if(e instanceof ApiError)return reply({error:e.message},e.status);
 console.error("Cooper application error:",e instanceof Error?e.name:"Unknown");
 return reply({error:"Something went wrong. Please try again."},500);
}

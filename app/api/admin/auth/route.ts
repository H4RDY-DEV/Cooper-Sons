import { NextRequest } from "next/server";
import { ApiError,cookieName,ensureJSON,fail,reply,signIn } from "../../../../lib/backend";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(req:NextRequest){
 try{
  ensureJSON(req);
  const body=await req.json();
  if(body.action==="logout"){
   const res=reply({ok:true});
   res.cookies.set(cookieName,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});
   return res;
  }
  if(body.action!=="login"||typeof body.email!=="string"||typeof body.password!=="string"||body.email.length>254||body.password.length>1024)throw new ApiError("Enter your administrator email and password.");
  const session=await signIn(body.email.trim().toLowerCase(),body.password);
  const res=reply({ok:true});
  res.cookies.set(cookieName,session.access_token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:Math.max(1,Math.min(session.expires_in||3600,3600))});
  return res;
 }catch(e){return fail(e);}
}

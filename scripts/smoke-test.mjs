import http from "node:http";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";
const owner="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const other="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
const products=new Map(), enquiries=new Map();
const send=(res,status,body)=>{res.writeHead(status,{"Content-Type":"application/json"});res.end(body===undefined?undefined:JSON.stringify(body));};
const remote=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost");
  let raw="";for await(const chunk of req)raw+=chunk;
  const body=raw?JSON.parse(raw):undefined;
  if(url.pathname==="/auth/v1/token"){
   if(body.password!=="mock-password")return send(res,400,{});
   const id=body.email==="owner@example.test"?owner:other;
   return send(res,200,{access_token:id,expires_in:3600,user:{id,email:body.email,email_confirmed_at:"now"}});
  }
  if(url.pathname==="/auth/v1/user"){
   const id=req.headers.authorization?.split(" ")[1];
   return [owner,other].includes(id)?send(res,200,{id,email:"mock@example.test",email_confirmed_at:"now"}):send(res,401,{});
  }
  if(req.headers.apikey!=="mock-service"||req.headers.authorization!=="Bearer mock-service")return send(res,403,{});
  const table=url.pathname.endsWith("cooper_products")?products:url.pathname.endsWith("cooper_enquiries")?enquiries:undefined;
  if(!table)return send(res,404,{});
  const id=url.searchParams.get("id")?.replace(/^eq\./,"");
  if(req.method==="GET")return send(res,200,[...table.values()]);
  if(req.method==="POST"){table.set(body.id,body);return send(res,201);}
  if(req.method==="PATCH"&&table.has(id)){table.set(id,{...table.get(id),...body});return send(res,200,[table.get(id)]);}
  if(req.method==="DELETE"&&table.has(id)){const old=table.get(id);table.delete(id);return send(res,200,[old]);}
  return send(res,200,[]);
 }catch{return send(res,500,{});}
});
remote.listen(0,"127.0.0.1"); await once(remote,"listening");
const probe=http.createServer();probe.listen(0,"127.0.0.1");await once(probe,"listening");const port=probe.address().port;await new Promise(r=>probe.close(r));
const origin="http://127.0.0.1:"+port;
const next=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(port)],{
 env:{...process.env,SUPABASE_URL:"http://127.0.0.1:"+remote.address().port,SUPABASE_ANON_KEY:"mock-anon",SUPABASE_SERVICE_ROLE_KEY:"mock-service",ADMIN_USER_ID:owner,NEXT_TELEMETRY_DISABLED:"1"},stdio:"ignore"
});
try{
 let ready=false;for(let i=0;i<80;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await delay(150);}
 assert.equal(ready,true,"Next production server did not start");
 for(const path of ["/","/shop","/services","/book","/admin"]){const res=await fetch(origin+path);assert.equal(res.status,200,path);assert.match(await res.text(),/Cooper/);}
 console.log("PASS: all five pages");
 let cookie="";
 const call=async(path,body,authenticated=false)=>fetch(origin+path,{...(body?{method:"POST",body:JSON.stringify(body)}:{}),headers:{...(body?{"Content-Type":"application/json","Origin":origin}:{}),...(authenticated?{Cookie:cookie}:{})}});
 let res=await call("/api/store?admin=1");assert.equal(res.status,401);
 res=await call("/api/store",{action:"save",name:"Unauthorised"});assert.equal(res.status,401);
 res=await call("/api/admin/auth",{action:"login",email:"other@example.test",password:"mock-password"});assert.equal(res.status,403);
 res=await call("/api/admin/auth",{action:"login",email:"owner@example.test",password:"bad"});assert.equal(res.status,401);
 res=await call("/api/admin/auth",{action:"login",email:"owner@example.test",password:"mock-password"});assert.equal(res.status,200);const setCookie=res.headers.get("set-cookie");assert.match(setCookie,/HttpOnly/i);assert.match(setCookie,/SameSite=lax/i);cookie=setCookie.split(";")[0];
 assert.equal((await call("/api/store?admin=1",null,true)).status,200);
 console.log("PASS: owner login, cookie, denied non-owner and unauthenticated access");
 const product={action:"save",name:"Mock Performance Part",category:"Intake",description:"Mock only",price:14999,stock:4,image:"/intake.webp"};
 res=await call("/api/store",product,true);assert.equal(res.status,200);
 const catalog=await (await call("/api/store")).json();assert.equal(catalog.products.length,1);const id=catalog.products[0].id;assert.equal(catalog.products[0].price,14999);
 res=await call("/api/store",{...product,id,price:19999,stock:2},true);assert.equal(res.status,200);
 assert.equal((await (await call("/api/store")).json()).products[0].price,19999);
 res=await call("/api/store",{action:"delete",id},true);assert.equal(res.status,200);assert.equal((await (await call("/api/store")).json()).products.length,0);
 console.log("PASS: create, update, delete, public catalogue sync");
 res=await call("/api/store",{action:"enquiry",name:"Test",email:"test@example.test",phone:"07000000000",vehicle:"VW Golf",registration:"",service:"VAG diagnostics",date:"",notes:"Mock test"});assert.equal(res.status,201);const enquiry=(await res.json()).id;
 res=await call("/api/store?admin=1",null,true);assert.equal((await res.json()).enquiries[0].id,enquiry);
 res=await call("/api/store",{action:"status",id:enquiry,status:"Contacted"},true);assert.equal(res.status,200);
 assert.equal((await (await call("/api/store?admin=1",null,true)).json()).enquiries[0].status,"Contacted");
 res=await call("/api/admin/auth",{action:"logout"},true);assert.equal(res.status,200);assert.match(res.headers.get("set-cookie"),/Max-Age=0/i);
 console.log("PASS: booking submission, inbox, enquiry status and logout");
 console.log("All smoke tests passed using a local mock Supabase API. No production data was accessed.");
}finally{next.kill();remote.close();}

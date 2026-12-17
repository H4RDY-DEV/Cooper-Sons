import { NextRequest } from "next/server";
import { ApiError,configured,db,ensureJSON,fail,reply,requireAdmin } from "../../../lib/backend";
import { demos,categories,services, type Product } from "../../catalog";
export const runtime="nodejs";
export const dynamic="force-dynamic";
type Enquiry={id:string;name:string;email:string;phone:string;vehicle:string;registration:string;service:string;date:string;notes:string;status:string;createdAt:string};
async function catalog(){
 if(!configured())return demos;
 return db<Product[]>("cooper_products?select=*&order=createdAt.desc,id.asc");
}
function field(data:Record<string,unknown>,k:string,max:number,required=true){
 const v=typeof data[k]==="string"?data[k].trim():"";
 if((required&&!v)||v.length>max)throw new ApiError("Please check "+k+"."); return v;
}
function parseProduct(data:Record<string,unknown>){
 const name=field(data,"name",100),category=field(data,"category",40),description=field(data,"description",1800),image=field(data,"image",600000,false);
 const price=Number(data.price),stock=Number(data.stock);
 if(!categories.includes(category)||data.price===null||data.stock===null||!Number.isInteger(price)||price<0||price>100000000||!Number.isInteger(stock)||stock<0||stock>100000)throw new ApiError("Invalid price, category or stock.");
 if(image&&!/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(image)&&!/^https:\/\//i.test(image)&&!/^\/(intake|intercooler|brakes|turbo)\.webp$/.test(image))throw new ApiError("Use an HTTPS image URL or upload a supported image.");
 return {name,category,description,image,price,stock,demo:0};
}
function idFilter(id:string){
 if(!/^(example-[1-4]|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(id))throw new ApiError("Invalid record.");
 return "id=eq."+encodeURIComponent(id);
}
export async function GET(req:NextRequest){
 try{
  if(req.nextUrl.searchParams.get("admin")==="1"){
   await requireAdmin(req);
   const [products,enquiries]=await Promise.all([catalog(),db<Enquiry[]>("cooper_enquiries?select=*&order=createdAt.desc")]);
   return reply({products,enquiries});
  }
  return reply({products:await catalog(),configured:configured()});
 }catch(e){return fail(e);}
}
export async function POST(req:NextRequest){
 try{
  ensureJSON(req);
  const data=await req.json() as Record<string,unknown>;
  if(!data||typeof data!=="object")throw new ApiError("Invalid request.");
  if(data.action==="enquiry"){
   if(!configured())throw new ApiError("Online bookings are not available until the database is connected.",503);
   const name=field(data,"name",100),email=field(data,"email",150),phone=field(data,"phone",40),vehicle=field(data,"vehicle",120),registration=field(data,"registration",20,false),service=field(data,"service",180),date=field(data,"date",20,false),notes=field(data,"notes",2500,false);
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new ApiError("Please check your email and preferred date.");
   if(![...services.map(s=>s.name),"Parts enquiry","Other"].includes(service))throw new ApiError("Please select a valid service.");
   const id=crypto.randomUUID();
   await db("cooper_enquiries",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({id,name,email,phone,vehicle,registration,service,date,notes,status:"New",createdAt:new Date().toISOString()})});
   return reply({id},201);
  }
  await requireAdmin(req);
  if(data.action==="status"){
   const id=field(data,"id",80),status=field(data,"status",30);
   if(!["New","Contacted","Closed"].includes(status))throw new ApiError("Invalid status.");
   const updated=await db<Enquiry[]>("cooper_enquiries?"+idFilter(id),{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({status})});
   if(!updated.length)throw new ApiError("Enquiry not found.",404);
   return reply({ok:true});
  }
  if(data.action==="save"){
   const product=parseProduct(data);
   if(typeof data.id==="string"&&data.id){
    const updated=await db<Product[]>("cooper_products?"+idFilter(data.id),{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(product)});
    if(!updated.length)throw new ApiError("Product not found.",404);
   }else{
    await db("cooper_products",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({...product,id:crypto.randomUUID(),createdAt:new Date().toISOString()})});
   }
   return reply({ok:true});
  }
  if(data.action==="delete"){
   const removed=await db<Product[]>("cooper_products?"+idFilter(field(data,"id",80)),{method:"DELETE",headers:{Prefer:"return=representation"}});
   if(!removed.length)throw new ApiError("Product not found.",404);
   return reply({ok:true});
  }
  throw new ApiError("Unknown action.");
 }catch(e){return fail(e);}
}

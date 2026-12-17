export type Product={id:string;name:string;category:string;price:number;stock:number;description:string;image:string;demo:number;createdAt:string};
export const categories=["Intake","Cooling","Braking","Turbo & performance","Maintenance","Other"];
const initial=[
 ["Performance Air Intake","Intake",14999,"High-flow intake kit. Check vehicle fitment before ordering.","/intake.webp"],
 ["Aluminium Intercooler","Cooling",29999,"Front-mount performance cooling upgrade. Fitment to be confirmed.","/intercooler.webp"],
 ["Performance Brake Kit","Braking",24999,"Upgraded brake hardware. Vehicle-specific options available.","/brakes.webp"],
 ["Turbocharger Upgrade","Turbo & performance",59999,"Performance turbo upgrade options for compatible VAG vehicles.","/turbo.webp"]
] as const;
export const demos:Product[]=initial.map((p,i)=>({id:"example-"+(i+1),name:p[0],category:p[1],price:p[2],stock:1,description:p[3],image:p[4],demo:1,createdAt:"2026-12-17"}));
export const services=[
 {name:"Servicing & repairs",tag:"MECHANICAL",description:"Routine servicing, wear-and-tear repairs and mechanical maintenance tailored to your vehicle.",items:["Oil and filter servicing","Brakes and suspension","Mechanical fault diagnosis"],photo:"/service.webp",symbol:"wrench"},
 {name:"VAG diagnostics",tag:"SPECIALIST",description:"Fault finding for Volkswagen, Audi, SEAT and Škoda vehicles, helping identify issues before parts are replaced.",items:["Diagnostic scans","Electrical and sensor faults","Engine management"],photo:"/diagnostics.webp",symbol:"scan"},
 {name:"Performance tuning",tag:"PERFORMANCE",description:"Discuss tailored tuning options, vehicle health and supporting modifications for your build.",items:["ECU tuning enquiries","Performance upgrades","Vehicle health checks"],photo:"/tuning.webp",symbol:"gauge"},
 {name:"Performance parts",tag:"UPGRADES",description:"Source and fit compatible parts to complement your vehicle, from intake and cooling to braking upgrades.",items:["Intake and cooling","Brakes and chassis","Parts sourcing and fitment"],photo:"/intercooler.webp",symbol:"box"}
];
export const money=(p:number)=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(p/100);

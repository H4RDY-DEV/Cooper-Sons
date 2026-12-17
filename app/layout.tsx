import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
 title:"Cooper & Sons | VAG Specialists, Performance & Tuning",
 description:"Explore specialist mechanical work, VAG diagnostics, performance tuning and automotive parts with Cooper & Sons.",
 icons:{icon:"/cooper-logo.webp"}
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en-GB"><body>{children}</body></html>
}

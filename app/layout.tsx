import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
 title:"Cooper & Son’s | VAG Specialists, Performance & Tuning",
 description:"Explore specialist mechanical work, VAG diagnostics, performance tuning and automotive parts with Cooper & Son’s.",
 icons:{icon:"/cooper-logo.webp"}
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en-GB"><body>{children}</body></html>
}

import './globals.css';
import DeviceTracker from '@/components/DeviceTracker';
export const metadata={title:'Barbados',description:'Barbería, reservas, tienda y atención personalizada Barbados.',applicationName:'Barbados Suite',manifest:'/manifest.webmanifest',icons:{icon:[{url:'/icon-192.png',sizes:'192x192',type:'image/png'},{url:'/icon-512.png',sizes:'512x512',type:'image/png'}],apple:'/icon-192.png'},robots:{index:true,follow:true}};
export const viewport={width:'device-width',initialScale:1,themeColor:'#151515'};
export default function RootLayout({children}){return <html lang="es"><body><DeviceTracker />{children}</body></html>;}

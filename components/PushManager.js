'use client';
import { useState } from 'react';
import { BellRing } from 'lucide-react';
function base64ToBytes(base64){const padding='='.repeat((4-base64.length%4)%4);const raw=atob((base64+padding).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));}
export default function PushManager(){
 const [state,setState]=useState('');
 async function enable(){
  try{
   if(!('serviceWorker'in navigator)||!('PushManager'in window))throw new Error('Este navegador no admite notificaciones push.');
   const permission=await Notification.requestPermission();if(permission!=='granted')throw new Error('No se concedió permiso de notificaciones.');
   const reg=await navigator.serviceWorker.register('/sw.js');
   const key=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;if(!key)throw new Error('El administrador aún no configuró VAPID.');
   const subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64ToBytes(key)});
   const res=await fetch('/api/push/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(subscription.toJSON())});
   const data=await res.json();if(!res.ok)throw new Error(data.error||'No se pudo activar.');setState('Notificaciones activadas');
  }catch(e){setState(e.message);}
 }
 return <button className="btn btn-ghost btn-sm" onClick={enable}><BellRing size={16}/> Activar alertas {state&&<span className="push-state">{state}</span>}</button>;
}

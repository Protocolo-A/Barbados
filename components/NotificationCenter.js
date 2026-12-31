'use client';
import { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { io } from 'socket.io-client';
export default function NotificationCenter(){
 const [items,setItems]=useState([]),[open,setOpen]=useState(false);
 async function load(){const r=await fetch('/api/notifications');if(r.ok){const d=await r.json();setItems(d.notifications||[]);}}
 useEffect(()=>{load();const t=setInterval(load,30000);const socket=io({withCredentials:true,transports:['websocket','polling']});socket.on('notification:new',n=>{setItems(old=>[n,...old.filter(x=>x.id!==n.id)].slice(0,60));try{const C=window.AudioContext||window.webkitAudioContext;const c=new C();const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.value=.035;o.start();o.stop(c.currentTime+.14);if(c.state==='suspended')c.resume();}catch{}if('Notification'in window&&Notification.permission==='granted'){new Notification(n.title,{body:n.body,icon:'/icon-192.png'});}});return()=>{clearInterval(t);socket.disconnect();};},[]);
 async function mark(id){await fetch(`/api/notifications/${id}`,{method:'PATCH'});load();}
 const unread=items.filter(x=>!x.readAt).length;
 return <div className="notification-wrap"><button className="icon-btn" onClick={()=>setOpen(!open)} aria-label="Notificaciones"><Bell size={18}/>{unread>0&&<i className="notif-count">{unread}</i>}</button>{open&&<div className="notification-pop"><div className="row-between"><b>Notificaciones</b><button className="link-btn" onClick={()=>setOpen(false)}>Cerrar</button></div>{items.length===0?<p className="muted">No tienes notificaciones.</p>:items.map(n=><div className={`notification-item ${n.readAt?'read':''}`} key={n.id}><div><b>{n.title}</b><p>{n.body}</p><small>{new Date(n.createdAt).toLocaleString('es-SV')}</small></div>{!n.readAt&&<button className="icon-btn" onClick={()=>mark(n.id)} title="Marcar como leída"><Check size={16}/></button>}</div>)}</div>}</div>;
}

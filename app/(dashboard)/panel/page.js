import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
export default async function PanelRedirect(){const user=await getUser();if(!user?.active)redirect('/login');if(user.role==='ADMIN')redirect('/panel/admin');if(user.role==='BARBER')redirect('/panel/barbero');redirect('/panel/cliente');}

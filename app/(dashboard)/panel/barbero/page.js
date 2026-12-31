import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import PanelApp from '@/components/PanelApp';
export default async function BarberPage(){const user=await getUser();if(!user?.active)redirect('/login');if(user.role!=='BARBER')redirect('/panel');return <PanelApp user={user}/>;}

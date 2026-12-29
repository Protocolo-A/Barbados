import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import PanelApp from '@/components/PanelApp';
export default async function AdminPage(){const user=await getUser();if(!user?.active)redirect('/login');if(user.role!=='ADMIN')redirect('/panel');return <PanelApp user={user}/>;}

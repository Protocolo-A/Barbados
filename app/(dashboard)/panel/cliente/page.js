import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import PanelApp from '@/components/PanelApp';
export default async function ClientPage(){const user=await getUser();if(!user?.active)redirect('/login');if(user.role!=='CLIENT')redirect('/panel');return <PanelApp user={user}/>;}

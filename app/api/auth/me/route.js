import { getUser } from '@/lib/auth';
import { json } from '@/lib/http';
export async function GET() { const user = await getUser(); return json({ user: user?.active ? user : null }); }

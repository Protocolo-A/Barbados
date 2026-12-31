import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error } from '@/lib/http';
function parseRange(url){
 const {searchParams}=new URL(url); const preset=searchParams.get('period')||'month'; const eventName=searchParams.get('event')||undefined;
 const now=new Date(); let from=new Date(now);
 if(preset==='day')from.setHours(0,0,0,0);
 else if(preset==='week'){const day=(now.getDay()+6)%7;from.setDate(now.getDate()-day);from.setHours(0,0,0,0);}
 else if(preset==='year'){from=new Date(now.getFullYear(),0,1);}
 else if(preset==='all'){from=new Date(2000,0,1);}
 else from=new Date(now.getFullYear(),now.getMonth(),1);
 const to=now;
 return {from,to,eventName,preset};
}
export async function GET(request){
 const user=await requireUser(['ADMIN']); if(!user)return error('No autorizado.',403);
 const {from,to,eventName,preset}=parseRange(request.url);
 const saleWhere={occurredAt:{gte:from,lt:to},...(eventName?{eventName}:{})};
 const expenseWhere={incurredAt:{gte:from,lt:to},...(eventName?{eventName}:{})};
 const [sales,expenses,appointments,orders,products,users,productStock]=await Promise.all([
  prisma.sale.findMany({where:saleWhere,select:{gross:true,cost:true,profit:true,occurredAt:true,eventName:true,kind:true}}),
  prisma.expense.findMany({where:expenseWhere,select:{amount:true,incurredAt:true,category:true,eventName:true}}),
  prisma.appointment.count({where:{startsAt:{gte:from,lt:to}}}),
  prisma.order.count({where:{createdAt:{gte:from,lt:to}}}),
  prisma.product.count({where:{active:true}}),
  prisma.user.count({where:{active:true}}),
  prisma.product.findMany({where:{active:true},select:{id:true,name:true,stock:true,reservedStock:true}}),
 ]);
 const gross=sales.reduce((s,x)=>s+Number(x.gross),0); const productCost=sales.reduce((s,x)=>s+Number(x.cost),0); const expenseTotal=expenses.reduce((s,x)=>s+Number(x.amount),0); const profit=sales.reduce((s,x)=>s+Number(x.profit),0); const net=profit-expenseTotal;
 const daily=new Map();
 for(const sale of sales){const key=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/El_Salvador',year:'numeric',month:'2-digit',day:'2-digit'}).format(sale.occurredAt);daily.set(key,(daily.get(key)||0)+Number(sale.gross));}
 const trend=[...daily.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([date,total])=>({date,total:Number(total.toFixed(2))}));
 const eventNames=[...new Set([ ...sales.map(s=>s.eventName), ...expenses.map(e=>e.eventName)].filter(Boolean))];
 const lowStock=productStock.map(p=>({...p,stock:Math.max(0,p.stock-p.reservedStock)})).filter(p=>p.stock<=5).sort((a,b)=>a.stock-b.stock).slice(0,8);
 return json({period:preset,range:{from:from.toISOString(),to:to.toISOString()},metrics:{gross,productCost,profit,expenses:expenseTotal,net,appointments,orders,products,users},trend,lowStock,eventNames});
}

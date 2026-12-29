import { prisma } from '@/lib/db';
import { requireOwner } from '@/lib/auth';
import { encryptSecret,decryptSecret } from '@/lib/crypto-config';
import { testWompiCredentials } from '@/lib/wompi';
import { json,error,sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';
import { z } from 'zod';
export async function GET(){
 const owner=await requireOwner();if(!owner)return error('Solo el propietario puede administrar la pasarela.',403);
 const saved=await prisma.integrationSettings.findUnique({where:{id:'global'}});
 const savedConfigured=Boolean(saved?.wompiClientIdEncrypted&&saved?.wompiClientSecretEncrypted);
 const envConfigured=Boolean(process.env.WOMPI_CLIENT_ID&&process.env.WOMPI_CLIENT_SECRET);
 return json({configured:savedConfigured||envConfigured,enabled:saved?saved.wompiEnabled:process.env.WOMPI_ENABLED==='true',source:savedConfigured?'panel seguro':envConfigured?'variables de entorno':'sin configurar'});
}
const schema=z.object({clientId:z.string().trim().min(1).max(200).optional(),clientSecret:z.string().trim().min(1).max(500).optional(),enabled:z.boolean()});
export async function PATCH(request){
 const owner=await requireOwner();if(!owner)return error('Solo el propietario puede administrar la pasarela.',403);if(!sameOrigin(request))return error('Origen no permitido.',403);
 const p=schema.safeParse(await request.json().catch(()=>null));if(!p.success)return error('Datos de configuración inválidos.',422);
 const existing=await prisma.integrationSettings.findUnique({where:{id:'global'}});
 let clientId=p.data.clientId;let clientSecret=p.data.clientSecret;
 if(!clientId)clientId=existing?.wompiClientIdEncrypted?decryptSecret(existing.wompiClientIdEncrypted):(process.env.WOMPI_CLIENT_ID||'');
 if(!clientSecret)clientSecret=existing?.wompiClientSecretEncrypted?decryptSecret(existing.wompiClientSecretEncrypted):(process.env.WOMPI_CLIENT_SECRET||'');
 if(p.data.enabled&&(!clientId||!clientSecret))return error('Ingresa el App ID y el API Secret antes de activar la pasarela.',422);
 const credentialsChanged=Boolean(p.data.clientId||p.data.clientSecret);
 if((p.data.enabled||credentialsChanged)&&clientId&&clientSecret){try{await testWompiCredentials(clientId,clientSecret);}catch(e){return error('Wompi rechazó las credenciales. Revisa el App ID y API Secret.',422);}}
 const data={wompiEnabled:p.data.enabled,updatedById:owner.id,...(clientId&&clientSecret?{wompiClientIdEncrypted:encryptSecret(clientId),wompiClientSecretEncrypted:encryptSecret(clientSecret)}:{})};
 await prisma.integrationSettings.upsert({where:{id:'global'},create:{id:'global',...data},update:data});
 await audit(request,owner.id,'UPDATE','IntegrationSettings','global',{wompiEnabled:p.data.enabled});
 return json({ok:true,configured:Boolean(clientId&&clientSecret),enabled:p.data.enabled});
}

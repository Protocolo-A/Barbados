import crypto from 'node:crypto';
import { prisma } from '@/lib/db';
import { decryptSecret } from '@/lib/crypto-config';

let tokenCache = { value: null, expiresAt: 0, keyId: '' };
const authUrl = () => process.env.WOMPI_AUTH_URL || 'https://id.wompi.sv/connect/token';
const apiUrl = () => process.env.WOMPI_API_URL || 'https://api.wompi.sv';
export async function getWompiCredentials(){
 const saved=await prisma.integrationSettings.findUnique({where:{id:'global'}});
 const hasSavedPair=Boolean(saved?.wompiClientIdEncrypted&&saved?.wompiClientSecretEncrypted);
 return {
  clientId:hasSavedPair?decryptSecret(saved.wompiClientIdEncrypted):(process.env.WOMPI_CLIENT_ID||''),
  clientSecret:hasSavedPair?decryptSecret(saved.wompiClientSecretEncrypted):(process.env.WOMPI_CLIENT_SECRET||''),
  enabled:saved?saved.wompiEnabled:process.env.WOMPI_ENABLED==='true',
 };
}
export async function isWompiEnabled(){const c=await getWompiCredentials();return Boolean(c.enabled&&c.clientId&&c.clientSecret);}
async function requestToken(clientId,clientSecret){
 if(!clientId||!clientSecret)throw new Error('El propietario debe configurar las credenciales de Wompi.');
 const body=new URLSearchParams({grant_type:'client_credentials',client_id:clientId,client_secret:clientSecret,audience:'wompi_api'});
 const response=await fetch(authUrl(),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,cache:'no-store',signal:AbortSignal.timeout(15000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok||!data.access_token)throw new Error(`No se pudo autenticar con Wompi (${response.status}).`);
 return {token:data.access_token,expiresIn:Number(data.expires_in||3600)};
}
export async function testWompiCredentials(clientId,clientSecret){return requestToken(clientId,clientSecret);}
export async function wompiToken(){
 const c=await getWompiCredentials();
 const keyId=crypto.createHash('sha256').update(`${c.clientId}:${c.clientSecret}`).digest('hex');
 if(tokenCache.value&&tokenCache.keyId===keyId&&tokenCache.expiresAt>Date.now()+60000)return tokenCache.value;
 const data=await requestToken(c.clientId,c.clientSecret);
 tokenCache={value:data.token,expiresAt:Date.now()+data.expiresIn*1000,keyId};return tokenCache.value;
}
export async function createWompiPaymentLink({reference,amount,title,description,expiresAt=null}){
 const token=await wompiToken();const appUrl=process.env.APP_URL;
 if(!appUrl||(process.env.NODE_ENV==='production'&&!appUrl.startsWith('https://')))throw new Error('APP_URL debe ser HTTPS en producción.');
 const payload={identificadorEnlaceComercio:reference,monto:Number(amount.toFixed(2)),nombreProducto:title.slice(0,180),infoProducto:{descripcionProducto:(description||title).slice(0,500)},configuracion:{urlRedirect:`${appUrl}/pago/resultado`,esMontoEditable:false,esCantidadEditable:false,cantidadPorDefecto:1,duracionInterfazIntentoMinutos:30,urlRetorno:`${appUrl}/panel`,urlWebhook:`${appUrl}/api/webhooks/wompi`,notificarTransaccionCliente:true},limitesDeUso:{cantidadMaximaPagosExitosos:1},...(expiresAt?{vigencia:{fechaFin:expiresAt.toISOString()}}:{})};
 const response=await fetch(`${apiUrl()}/EnlacePago`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store',signal:AbortSignal.timeout(20000)});
 const data=await response.json().catch(()=>({}));if(!response.ok||!data.urlEnlace)throw new Error(`Wompi no pudo crear el enlace de pago (${response.status}).`);return data;
}
export async function verifyWompiWebhook(rawBody,suppliedHash){
 const c=await getWompiCredentials();if(!c.clientSecret||!suppliedHash)return false;
 const expected=crypto.createHmac('sha256',c.clientSecret).update(rawBody,'utf8').digest('hex');const a=Buffer.from(expected.toLowerCase());const b=Buffer.from(String(suppliedHash).toLowerCase());return a.length===b.length&&crypto.timingSafeEqual(a,b);
}

import Link from 'next/link';
import { Clock3 } from 'lucide-react';
export default function PaymentResult(){return <div className="payment-result container"><span className="result-icon"><Clock3/></span><span className="eyebrow">PAGO EN VALIDACIÓN</span><h1>Estamos confirmando tu pago.</h1><p>Wompi notifica el resultado directamente al servidor de Barbados. El panel se actualizará cuando recibamos y validemos esa confirmación. No cierres tu pedido ni compartas datos de tarjeta por chat.</p><Link href="/panel" className="btn btn-primary">Ir a mi panel</Link></div>;}

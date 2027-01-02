import PublicHeader from '@/components/PublicHeader';
import Link from 'next/link';
export default function PublicLayout({children}){return <><PublicHeader/>{children}<footer className="site-footer"><div className="container footer-inner"><div><b>BARBADOS</b><p>BARBADOS | Berberia Â· San Salvador, El Salvador</p></div><div className="footer-links"><Link href="/servicios">Servicios</Link><Link href="/tienda">Tienda</Link><Link href="/login">Mi cuenta</Link></div><small>Â© {new Date().getFullYear()} Barbados. Todos los derechos reservados.</small></div></footer></>;}



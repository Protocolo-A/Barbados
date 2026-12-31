import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Check, Clock3, ShieldCheck, ShoppingBag, Sparkles, Scissors } from 'lucide-react';
import HomeHeroMedia from '@/components/HomeHeroMedia';
import HomeMediaSlot from '@/components/HomeMediaSlot';

export default function Home() {
  return (
    <>
      <section className="hero-section">
        <HomeHeroMedia />
        <div className="hero-overlay" />
        <div className="container hero-content">
          <div className="hero-copy">
            <span className="eyebrow gold">BARBADOS · BARBERÍA</span>
            <h1>
              BARBADOS
              <br />
              <em>Donde tu eres el lord</em>
            </h1>
            <p>Un espacio para cuidar tu imagen, descubrir productos y disfrutar una experiencia hecha a tu medida.</p>
            <div className="hero-actions">
              <Link href="/servicios" className="btn btn-primary">
                Reservar una cita <ArrowUpRight size={17} />
              </Link>
              <Link href="/tienda" className="btn btn-light-outline">
                Explorar tienda
              </Link>
            </div>
            <div className="hero-points">
              <span>
                <Check size={15} /> Atención profesional
              </span>
              <span>
                <Check size={15} /> Productos seleccionados
              </span>
            </div>
          </div>
          <div className="hero-stamp">
            <span>BARBADOS</span>
            <b>EST. 2015</b>
            <i>BARBADOS.BARBERIA</i>
          </div>
        </div>
      </section>
      <section className="intro-strip">
        <div className="container intro-grid">
          <div>
            <span className="eyebrow">LA EXPERIENCIA BARBADOS</span>
            <h2>
              Más que un corte.
              <br />
              Un espacio para ti.
            </h2>
          </div>
          <p>
            Servicios de barbería, atención personalizada y una selección de artículos para acompañar tu estilo. Reserva, compra y mantente conectado con nuestro equipo desde un solo lugar.
          </p>
        </div>
      </section>
      <section className="container section feature-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">DESCUBRE BARBADOS</span>
            <h2>
              Todo lo que buscas,
              <br />
              en un mismo lugar.
            </h2>
          </div>
          <p>Diseñado para hacerte la vida más fácil, con una experiencia clara desde tu teléfono o computadora.</p>
        </div>
        <div className="feature-grid">
          <Link href="/servicios" className="feature-card feature-dark">
                    <HomeMediaSlot slot="home_card_services" className="slot-media-layer" alt="Reserva tu próximo servicio" />
<span className="feature-icon">
              <Scissors />
            </span>
            <div>
              <small>01 · BARBERÍA</small>
              <h3>
                Reserva tu
                <br />
                próximo servicio.
              </h3>
              <span className="feature-link">
                Ver servicios <ArrowUpRight size={16} />
              </span>
            </div>
          </Link>
          <Link href="/tienda?categoria=BARBER" className="feature-card feature-sand">
                    <HomeMediaSlot slot="home_card_barber" className="slot-media-layer" alt="Productos para tu mejor versión" />
<span className="feature-icon">
              <Sparkles />
            </span>
            <div>
              <small>02 · CUIDADO PERSONAL</small>
              <h3>
                Productos para
                <br />
                tu mejor versión.
              </h3>
              <span className="feature-link">
                Explorar barber <ArrowUpRight size={16} />
              </span>
            </div>
          </Link>
          <Link href="/tienda?categoria=FASHION" className="feature-card feature-olive">
                    <HomeMediaSlot slot="home_card_fashion" className="slot-media-layer" alt="Detalles que hacen la diferencia" />
<span className="feature-icon">
              <ShoppingBag />
            </span>
            <div>
              <small>03 · MODA & GOODS</small>
              <h3>
                Detalles que
                <br />
                hacen la diferencia.
              </h3>
              <span className="feature-link">
                Ver colección <ArrowUpRight size={16} />
              </span>
            </div>
          </Link>
        </div>
      </section>
      <section className="booking-banner">
              <HomeMediaSlot slot="home_booking_banner" className="slot-media-layer" alt="Un buen corte empieza con una cita" />
<div className="container booking-banner-inner">
          <div>
            <span className="eyebrow gold">TU TIEMPO, TU ESTILO</span>
            <h2>
              Un buen corte
              <br />
              empieza con una cita.
            </h2>
            <p>Elige tu servicio, horario y barbero desde el sistema de reservas.</p>
          </div>
          <Link href="/servicios" className="btn btn-primary">
            Agendar ahora <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <section className="container section promise-section">
        <div className="promise-item">
          <ShieldCheck />
          <div>
            <b>Pagos seguros</b>
            <span>Pasarela externa y confirmación del servidor.</span>
          </div>
        </div>
        <div className="promise-item">
          <CalendarDays />
          <div>
            <b>Reservas sencillas</b>
            <span>Consulta tus citas desde tu panel personal.</span>
          </div>
        </div>
        <div className="promise-item">
          <Clock3 />
          <div>
            <b>Atención conectada</b>
            <span>Mensajes y notificaciones de tu equipo.</span>
          </div>
        </div>
      </section>
    </>
  );
}


import ServicesBooking from '@/components/ServicesBooking';
import SiteBanner from '@/components/SiteBanner';

export default function ServicesPage() {
  return (
    <>
      <SiteBanner
        slot="services_hero"
        className="page-banner services-banner"
        eyebrow="BARBADOS BARBER"
        titleLines={[
          { text: 'Haz espacio ' },
          { text: 'para ti.', em: true },
        ]}
      />
      <ServicesBooking />
    </>
  );
}

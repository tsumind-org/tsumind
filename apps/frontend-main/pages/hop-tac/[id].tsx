import type { GetStaticPropsContext } from 'next';
import PartnerPage from '../../components/PartnerPage';
import { PARTNER_PRODUCTS } from '../../lib/hopTac';

// Trang tĩnh hoàn toàn: danh bạ nằm trong mã nguồn, id lạ là 404 thật.
export const getStaticPaths = () => ({
  paths: PARTNER_PRODUCTS.map((p) => ({ params: { id: p.id } })),
  fallback: false,
});

export const getStaticProps = ({ params }: GetStaticPropsContext) => ({
  props: { id: String(params?.id) },
});

export default function HopTacSanPham({ id }: { id: string }) {
  return <PartnerPage key={id} id={id} />;
}

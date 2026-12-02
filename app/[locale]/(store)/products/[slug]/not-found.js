import { useTranslations } from 'next-intl';
import { Link } from '../../../../../i18n/navigation';

export default function NotFound() {
  const t = useTranslations('productPage.notFound');
  return (
    <main id="main-content" className="st-notfound">
      <div className="container">
        <div className="st-empty">
          <h1>{t('title')}</h1>
          <p>{t('description')}</p>
          <Link href="/products" className="btn btn-primary">{t('backToStore')}</Link>
        </div>
      </div>
    </main>
  );
}

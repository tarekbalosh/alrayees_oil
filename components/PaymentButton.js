import { getTranslations } from 'next-intl/server';
import { Link } from '../i18n/navigation';

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ width: '20px', height: '20px' }}
  >
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

export default async function PaymentButton() {
  const t = await getTranslations('home');
  return (
    <Link href="/products" className="btn-payment">
      <CheckIcon />
      <span>{t('payment.button')}</span>
    </Link>
  );
}

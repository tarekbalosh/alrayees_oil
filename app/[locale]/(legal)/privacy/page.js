import { getTranslations } from 'next-intl/server';
import { redirect } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata.js';
import LegalShell, { LegalContactCard, LegalMetaBar, LegalValue } from '../../../../components/legal/LegalShell';
import { COMPANY_LEGAL_CONFIG, POLICY_TIMELINES } from '../../../../config/legal.js';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal.privacy.meta' });
  return {
    ...buildMetadata({
      locale,
      path: '/privacy',
      title: t('title'),
      description: t('description'),
      ogDescription: t('ogDescription'),
    }),
    robots: { index: true, follow: true },
  };
}

export default async function PrivacyPolicyPage({ params, searchParams }) {
  const { locale } = await params;
  const sp = (await searchParams) || {};
  const legacyLang = String(Array.isArray(sp.lang) ? sp.lang[0] : sp.lang || '').toLowerCase();
  if (legacyLang === 'ar' || legacyLang === 'en') {
    redirect({ href: '/privacy', locale: legacyLang });
  }

  const c = COMPANY_LEGAL_CONFIG;
  const t = POLICY_TIMELINES;

  const enContent = (
    <>
      <LegalMetaBar lang="en" />
      <p className="lg-intro">
        <strong><LegalValue field="companyName" label="Company Name" /></strong> (SSM Reg. No.{' '}
        <LegalValue field="ssmNumber" label="SSM Registration Number" />) respects your privacy and is committed to
        protecting your personal data in accordance with the{' '}
        <strong>Personal Data Protection Act 2010 (Act 709) of Malaysia (&ldquo;PDPA 2010&rdquo;)</strong>. This
        Privacy Policy explains what personal data we collect when you visit{' '}
        <strong><LegalValue field="websiteDisplay" label="Website" /></strong>, submit an enquiry, or place an order,
        how we use and protect it, and your rights under Malaysian law.
      </p>

      <nav className="lg-toc" aria-label="Table of contents">
        <p className="lg-toc-title">On this page</p>
        <ol>
          <li><a href="#en-data-collected">1. Personal Data We Collect</a></li>
          <li><a href="#en-purpose">2. Purpose of Processing</a></li>
          <li><a href="#en-third-parties">3. Third-Party Disclosures &amp; Cross-Border Transfers</a></li>
          <li><a href="#en-payment-security">4. Payment Security (No Card Storage)</a></li>
          <li><a href="#en-retention">5. Data Retention</a></li>
          <li><a href="#en-rights">6. Your Rights Under PDPA 2010</a></li>
          <li><a href="#en-security">7. Data Security Measures</a></li>
          <li><a href="#en-cookies">8. Cookies &amp; Local Browser Storage</a></li>
          <li><a href="#en-dpo">9. Contact Our Data Protection Officer</a></li>
        </ol>
      </nav>

      <section id="en-data-collected" className="lg-article-section">
        <h2>1. Personal Data We Collect</h2>
        <p>When you place an order, request a quotation, or contact us, we may collect the following personal data:</p>
        <ul>
          <li><strong>Identity &amp; Business Details:</strong> Full name and company/organization name.</li>
          <li><strong>Contact Details:</strong> Email address and telephone / WhatsApp number.</li>
          <li><strong>Shipping &amp; Destination Details:</strong> Delivery street address, city, postal code, and destination country.</li>
          <li><strong>Order &amp; Transaction Records:</strong> Products ordered, container sizes or metric tonnage, order notes, order reference number, transaction currency ({c.currencyCode}), payment status, gateway transaction reference, and the timestamp and policy version of your checkout legal consent.</li>
          <li><strong>Communications:</strong> Information you voluntarily provide in contact enquiries, quotation requests, or customer support messages.</li>
        </ul>
        <p>
          Supplying mandatory checkout fields (name, email, phone, delivery address, city, and destination country) is
          necessary to process and deliver your order. If mandatory details are not provided, we will be unable to
          accept or fulfill your order.
        </p>
      </section>

      <section id="en-purpose" className="lg-article-section">
        <h2>2. Purpose of Processing</h2>
        <p>We process your personal data strictly for legitimate commercial and statutory purposes, including:</p>
        <ul>
          <li>Verifying, accepting, and fulfilling your wholesale or export orders;</li>
          <li>Facilitating online payment processing and confirming payment status;</li>
          <li>Arranging domestic delivery, international freight, export documentation, and customs coordination;</li>
          <li>Responding to product enquiries, quotations, refund/return claims, and after-sales support;</li>
          <li>Maintaining accounting, tax, audit, and statutory commercial records under Malaysian law; and</li>
          <li>Preventing fraud, unauthorized access, and misuse of our website and payment workflows.</li>
        </ul>
      </section>

      <section id="en-third-parties" className="lg-article-section">
        <h2>3. Third-Party Disclosures &amp; Cross-Border Transfers</h2>
        <p>
          We do <strong>not</strong> sell or rent your personal data. We disclose personal data only to trusted service
          providers and partners to the extent necessary to operate our store and fulfill your order:
        </p>
        <ul>
          <li><strong>Fiuu (Razer Merchant Services):</strong> Payment gateway provider used to process online payments securely and return transaction verification status.</li>
          <li><strong>Shipping Carriers, Freight Forwarders &amp; Customs Brokers:</strong> Logistics partners required to transport, clear, and deliver your order domestically or internationally.</li>
          <li><strong>Vercel Inc.:</strong> Cloud web hosting and edge infrastructure used to serve our website and API routes.</li>
          <li><strong>Neon (PostgreSQL):</strong> Managed cloud database provider used to store product catalog, customer, order, and payment audit records.</li>
          <li><strong>WhatsApp (Meta Platforms):</strong> When you voluntarily click our WhatsApp contact buttons or submit the enquiry form that opens WhatsApp, your message is transmitted via WhatsApp&apos;s platform subject to WhatsApp&apos;s privacy terms.</li>
          <li><strong>Legal &amp; Regulatory Authorities:</strong> Malaysian or destination-country customs, tax, law enforcement, or regulatory agencies when disclosure is required by law or valid legal process.</li>
        </ul>
        <div className="lg-callout">
          <strong>Cross-Border Data Transfers (PDPA 2010 Section 129):</strong> Because our cloud hosting (Vercel),
          managed database (Neon), messaging channel (WhatsApp), and international freight partners may process or
          store data on servers located outside Malaysia, your personal data may be transferred to and stored in
          jurisdictions outside Malaysia. Where such transfers occur, we take reasonable steps to ensure appropriate
          contractual and technical safeguards consistent with the PDPA 2010.
        </div>
      </section>

      <section id="en-payment-security" className="lg-article-section">
        <h2>4. Payment Security (No Card Storage)</h2>
        <p>
          <strong>{c.companyName} does NOT collect, view, or store your credit/debit card numbers, CVV/CVC security
          codes, or online banking passwords.</strong> All sensitive payment credentials are entered directly on
          Fiuu&apos;s PCI-DSS compliant Hosted Payment Page over encrypted HTTPS connections. We retain only
          non-sensitive transaction references (such as order number, Fiuu transaction ID, payment channel, status, and
          timestamp) for order fulfillment and accounting.
        </p>
      </section>

      <section id="en-retention" className="lg-article-section">
        <h2>5. Data Retention</h2>
        <p>
          We retain personal data only for as long as necessary to fulfill the purposes described in this Privacy Policy
          and to comply with Malaysian legal, tax, and accounting requirements. Order, invoice, and transaction records
          are generally retained for up to <strong>{t.dataRetentionYears.value} {t.dataRetentionYears.unitEn}</strong>{' '}
          from the completion of the transaction in line with Malaysian statutory record-keeping obligations, after
          which personal data is securely deleted or anonymized.
        </p>
      </section>

      <section id="en-rights" className="lg-article-section">
        <h2>6. Your Rights Under PDPA 2010</h2>
        <p>Subject to the provisions and exceptions of the Malaysia PDPA 2010, you have the right to:</p>
        <ul>
          <li><strong>Access:</strong> Request confirmation of whether we hold your personal data and request a copy of it;</li>
          <li><strong>Correction:</strong> Request correction of personal data that is inaccurate, incomplete, misleading, or out of date; and</li>
          <li><strong>Withdraw Consent / Limit Processing:</strong> Withdraw your consent or request that we cease processing your personal data for specific purposes (note that withdrawing consent for order or shipping data may prevent us from fulfilling an active order or legal obligation).</li>
        </ul>
        <p>
          We will verify your identity before fulfilling data requests and aim to respond within{' '}
          <strong>{t.pdpaResponseDays.value} {t.pdpaResponseDays.unitEn}</strong> in accordance with PDPA 2010
          requirements. A modest statutory processing fee may apply where permitted under the PDPA 2010 regulations.
        </p>
      </section>

      <section id="en-security" className="lg-article-section">
        <h2>7. Data Security Measures</h2>
        <p>
          We implement appropriate technical and organizational safeguards to protect personal data against unauthorized
          access, accidental loss, alteration, or disclosure, including HTTPS/TLS encryption in transit, cryptographic
          verification of payment gateway webhooks, role-restricted access to administrative systems, and secure
          cloud database access controls.
        </p>
      </section>

      <section id="en-cookies" className="lg-article-section">
        <h2>8. Cookies &amp; Local Browser Storage</h2>
        <p>We use minimal, strictly functional browser storage to operate the storefront:</p>
        <ul>
          <li><strong>Local / Session Storage:</strong> Stores your shopping cart items, selected destination country, legal page language preference, and paid-order cart-clearing state in your browser so your cart persists across pages.</li>
          <li><strong>Essential Session Cookies:</strong> An HTTP-only security cookie is used solely for internal staff authentication on our restricted administration area; storefront visitors are not tracked with third-party advertising cookies.</li>
        </ul>
        <p>
          You can clear or disable cookies and browser storage in your browser settings at any time, though doing so
          will clear your saved shopping cart.
        </p>
      </section>

      <section id="en-dpo" className="lg-article-section">
        <h2>9. Contact Our Data Protection Officer</h2>
        <p>
          If you have any questions about this Privacy Policy, wish to exercise your access or correction rights under
          the PDPA 2010, or have a privacy concern, please contact our Data Protection Officer:
        </p>
        <LegalContactCard lang="en" emailField="privacyEmail" includeDpo />
      </section>
    </>
  );

  const arContent = (
    <>
      <LegalMetaBar lang="ar" />
      <p className="lg-intro">
        تحترم شركة <strong><LegalValue field="companyName" label="Company Name" /></strong> (رقم تسجيل SSM:{' '}
        <span dir="ltr"><LegalValue field="ssmNumber" label="SSM Registration Number" /></span>) خصوصيتك وتلتزم بحماية
        بياناتك الشخصية وفقًا لأحكام{' '}
        <strong>قانون حماية البيانات الشخصية الماليزي لعام 2010 (القانون رقم 709 — PDPA 2010)</strong>. توضح سياسة
        الخصوصية هذه نوع البيانات التي نجمعها عند زيارتك لموقع{' '}
        <strong dir="ltr"><LegalValue field="websiteDisplay" label="Website" /></strong> أو تقديم استفسار أو إنشاء طلب، والغرض
        من معالجتها، والأطراف التي قد نشاركها معها، وحقوقك القانونية.
      </p>

      <nav className="lg-toc" aria-label="فهرس الصفحة">
        <p className="lg-toc-title">محتويات هذه الصفحة</p>
        <ol>
          <li><a href="#ar-data-collected">1. البيانات الشخصية التي نجمعها</a></li>
          <li><a href="#ar-purpose">2. الغرض من جمع البيانات ومعالجتها</a></li>
          <li><a href="#ar-third-parties">3. الإفصاح لأطراف ثالثة وتحويل البيانات خارج ماليزيا</a></li>
          <li><a href="#ar-payment-security">4. أمان الدفع وعدم تخزين بيانات البطاقات</a></li>
          <li><a href="#ar-retention">5. مدة الاحتفاظ بالبيانات</a></li>
          <li><a href="#ar-rights">6. حقوقك بموجب قانون PDPA 2010</a></li>
          <li><a href="#ar-security">7. إجراءات حماية البيانات</a></li>
          <li><a href="#ar-cookies">8. ملفات تعريف الارتباط والتخزين المحلي</a></li>
          <li><a href="#ar-dpo">9. التواصل مع مسؤول حماية البيانات</a></li>
        </ol>
      </nav>

      <section id="ar-data-collected" className="lg-article-section">
        <h2>1. البيانات الشخصية التي نجمعها</h2>
        <p>عند إنشاء طلب أو طلب عرض سعر أو التواصل معنا، قد نجمع البيانات التالية:</p>
        <ul>
          <li><strong>بيانات الهوية والجهة التجارية:</strong> الاسم الكامل واسم الشركة أو المؤسسة.</li>
          <li><strong>بيانات التواصل:</strong> عنوان البريد الإلكتروني ورقم الهاتف / واتساب.</li>
          <li><strong>بيانات الشحن والوجهة:</strong> عنوان التسليم التفصيلي والمدينة والرمز البريدي ودولة الوجهة.</li>
          <li><strong>بيانات الطلب والمعاملة:</strong> المنتجات المطلوبة وأحجام العبوات أو الأوزان بالطن المتري، وملاحظات الطلب، ورقم الطلب، وعملة المعاملة ({c.currencyCode})، وحالة الدفع، والمرجع التعريفي للمعاملة لدى بوابة الدفع، وتاريخ وإصدار موافقتك على السياسات القانونية عند الدفع.</li>
          <li><strong>المراسلات:</strong> أي معلومات تزوّدنا بها طوعًا ضمن نماذج الاستفسار أو رسائل الدعم.</li>
        </ul>
        <p>
          يُعدّ تقديم الحقول الإلزامية في صفحة الدفع ضروريًا لمعالجة طلبك وتنفيذه؛ وفي حال عدم تزويدنا بها فلن نتمكن
          من قبول الطلب أو شحنه.
        </p>
      </section>

      <section id="ar-purpose" className="lg-article-section">
        <h2>2. الغرض من جمع البيانات ومعالجتها</h2>
        <p>نعالج بياناتك الشخصية للأغراض التجارية والقانونية المشروعة فقط، وتشمل:</p>
        <ul>
          <li>التحقق من طلبات الشراء بالجملة والتصدير وقبولها وتنفيذها؛</li>
          <li>معالجة الدفع الإلكتروني والتحقق من حالة المعاملة؛</li>
          <li>ترتيب التوصيل المحلي أو الشحن الدولي وإعداد مستندات التصدير والتخليص؛</li>
          <li>الرد على الاستفسارات وطلبات التسعير ومطالبات الإرجاع أو الاسترداد وخدمة العملاء؛</li>
          <li>الامتثال للالتزامات المحاسبية والضريبية والتدقيقية بموجب القانون الماليزي؛</li>
          <li>الوقاية من الاحتيال والوصول غير المصرح به وإساءة استخدام المتجر.</li>
        </ul>
      </section>

      <section id="ar-third-parties" className="lg-article-section">
        <h2>3. الإفصاح لأطراف ثالثة وتحويل البيانات خارج ماليزيا</h2>
        <p>
          نحن <strong>لا نبيع</strong> بياناتك الشخصية ولا نؤجرها. ولا نفصح عنها إلا لمزودي الخدمات الموثوقين وبالقدر
          اللازم لتشغيل المتجر وتنفيذ طلبك:
        </p>
        <ul>
          <li><strong>بوابة الدفع Fiuu (Razer Merchant Services):</strong> لمعالجة المدفوعات الإلكترونية بأمان وإعادة نتيجة التحقق من الدفع.</li>
          <li><strong>شركات الشحن ووكلاء الشحن والتخليص الجمركي:</strong> لنقل الشحنات وتخليصها وتسليمها محليًا أو دوليًا.</li>
          <li><strong>استضافة Vercel:</strong> البنية التحتية السحابية لتشغيل الموقع وواجهات البرمجة.</li>
          <li><strong>قاعدة البيانات السحابية Neon (PostgreSQL):</strong> لحفظ بيانات الكتالوج والعملاء والطلبات وسجلات الدفع.</li>
          <li><strong>واتساب (WhatsApp / Meta):</strong> عند اختيارك التواصل معنا عبر أزرار واتساب أو نموذج الاستفسار الذي يفتح محادثة واتساب، تخضع المحادثة لسياسات خصوصية واتساب.</li>
          <li><strong>الجهات الحكومية والتنظيمية:</strong> الجمارك أو هيئات الضرائب أو الجهات القضائية في ماليزيا أو دولة الوجهة عندما يفرض القانون ذلك.</li>
        </ul>
        <div className="lg-callout">
          <strong>تحويل البيانات خارج ماليزيا (المادة 129 من قانون PDPA 2010):</strong> نظرًا لأن خدمات الاستضافة
          السحابية (Vercel) وقاعدة البيانات (Neon) وواتساب وشركاء الشحن الدولي قد تعالج البيانات أو تخزنها على خوادم
          خارج ماليزيا، فقد يتم نقل بياناتك الشخصية وتخزينها خارج ماليزيا مع اتخاذ الضمانات التعاقدية والتقنية
          المناسبة وفق متطلبات قانون PDPA 2010.
        </div>
      </section>

      <section id="ar-payment-security" className="lg-article-section">
        <h2>4. أمان الدفع وعدم تخزين بيانات البطاقات</h2>
        <p>
          <strong>لا تجمع شركة {c.companyName} ولا تطلع على ولا تخزّن أرقام بطاقات الائتمان أو الخصم الكاملة أو رمز
          الأمان (CVV/CVC) أو كلمات المرور المصرفية.</strong> يتم إدخال بيانات الدفع الحساسة مباشرةً على صفحة الدفع
          المستضافة والمتوافقة مع معايير PCI-DSS التابعة لبوابة Fiuu عبر اتصال مشفّر (HTTPS). ونحتفظ فقط بمرجع المعاملة
          وحالتها وقناتها وتاريخها لأغراض التنفيذ والمحاسبة.
        </p>
      </section>

      <section id="ar-retention" className="lg-article-section">
        <h2>5. مدة الاحتفاظ بالبيانات</h2>
        <p>
          نحتفظ ببياناتك الشخصية فقط للمدة اللازمة لتحقيق الأغراض المذكورة أعلاه والامتثال للمتطلبات القانونية
          والضريبية والمحاسبية في ماليزيا. وتُحفظ سجلات الطلبات والفواتير والمعاملات التجارية عادةً لمدة تصل إلى{' '}
          <strong>{t.dataRetentionYears.value} {t.dataRetentionYears.unitAr}</strong> من إتمام المعاملة وفق الالتزامات
          النظامية الماليزية، ثم تُحذف بشكل آمن أو تُجعل مجهولة الهوية.
        </p>
      </section>

      <section id="ar-rights" className="lg-article-section">
        <h2>6. حقوقك بموجب قانون PDPA 2010</h2>
        <p>وفقًا لأحكام واستثناءات قانون حماية البيانات الشخصية الماليزي (PDPA 2010)، يحق لك:</p>
        <ul>
          <li><strong>حق الوصول:</strong> طلب تأكيد ما إذا كنا نحتفظ ببياناتك الشخصية والحصول على نسخة منها؛</li>
          <li><strong>حق التصحيح:</strong> طلب تصحيح أي بيانات شخصية غير دقيقة أو غير مكتملة أو غير محدّثة؛</li>
          <li><strong>سحب الموافقة أو تقييد المعالجة:</strong> سحب موافقتك أو طلب إيقاف معالجة بياناتك لأغراض محددة (مع ملاحظة أن ذلك قد يحول دون إتمام طلب قائم أو الوفاء بالتزام قانوني).</li>
        </ul>
        <p>
          سنقوم بالتحقق من هويتك قبل تنفيذ أي طلب، ونسعى للرد خلال{' '}
          <strong>{t.pdpaResponseDays.value} {t.pdpaResponseDays.unitAr}</strong> وفق أحكام قانون PDPA 2010. وقد
          تنطبق رسوم معالجة نظامية رمزية في الحالات التي تجيزها اللوائح.
        </p>
      </section>

      <section id="ar-security" className="lg-article-section">
        <h2>7. إجراءات حماية البيانات</h2>
        <p>
          نطبّق إجراءات أمان تقنية وتنظيمية مناسبة لحماية البيانات الشخصية من الوصول غير المصرح به أو الفقدان أو
          التعديل أو الإفصاح، وتشمل التشفير عبر HTTPS/TLS، والتحقق التشفيري من إشعارات بوابة الدفع، وتقييد الوصول إلى
          لوحة الإدارة، وضوابط أمان قواعد البيانات السحابية.
        </p>
      </section>

      <section id="ar-cookies" className="lg-article-section">
        <h2>8. ملفات تعريف الارتباط والتخزين المحلي</h2>
        <p>نستخدم أدوات تخزين وظيفية ضرورية فقط لتشغيل المتجر:</p>
        <ul>
          <li><strong>التخزين المحلي والجلسة (Local / Session Storage):</strong> لحفظ محتويات سلة المشتريات ودولة الوجهة المختارة ولغة عرض الصفحات القانونية داخل متصفحك.</li>
          <li><strong>ملفات تعريف الارتباط الأساسية:</strong> يُستخدم ملف ارتباط أمني (HTTP-only) حصريًا لمصادقة موظفي الإدارة داخل لوحة التحكم، ولا نستخدم ملفات تتبع إعلانية لطرف ثالث على زوار المتجر.</li>
        </ul>
        <p>يمكنك مسح أو تعطيل ملفات الارتباط والتخزين المحلي من إعدادات متصفحك في أي وقت، مع العلم أن ذلك سيؤدي إلى إفراغ سلة المشتريات المحفوظة.</p>
      </section>

      <section id="ar-dpo" className="lg-article-section">
        <h2>9. التواصل مع مسؤول حماية البيانات</h2>
        <p>
          لأي استفسار حول سياسة الخصوصية أو لممارسة حقوق الوصول والتصحيح بموجب قانون PDPA 2010، يرجى التواصل مع
          مسؤول حماية البيانات لدينا عبر:
        </p>
        <LegalContactCard lang="ar" emailField="privacyEmail" includeDpo />
      </section>
    </>
  );

  return (
    <LegalShell
      pageKey="privacy"
      activeHref="/privacy"
      content={locale === 'ar' ? arContent : enContent}
    />
  );
}

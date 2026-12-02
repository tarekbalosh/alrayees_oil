import { getTranslations } from 'next-intl/server';
import { Link, redirect } from '../../../../i18n/navigation';
import { buildMetadata } from '../../../../lib/i18nMetadata.js';
import LegalShell, { LegalContactCard, LegalMetaBar, LegalValue } from '../../../../components/legal/LegalShell';
import { COMPANY_LEGAL_CONFIG, POLICY_TIMELINES } from '../../../../config/legal.js';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal.terms.meta' });
  return {
    ...buildMetadata({
      locale,
      path: '/terms',
      title: t('title'),
      description: t('description'),
      ogDescription: t('ogDescription'),
    }),
    robots: { index: true, follow: true },
  };
}

export default async function TermsPage({ params, searchParams }) {
  const { locale } = await params;
  const sp = (await searchParams) || {};
  const legacyLang = String(Array.isArray(sp.lang) ? sp.lang[0] : sp.lang || '').toLowerCase();
  if (legacyLang === 'ar' || legacyLang === 'en') {
    redirect({ href: '/terms', locale: legacyLang });
  }

  const c = COMPANY_LEGAL_CONFIG;
  const t = POLICY_TIMELINES;

  const enContent = (
    <>
      <LegalMetaBar lang="en" />
      <p className="lg-intro">
        These Terms &amp; Conditions govern your access to{' '}
        <strong><LegalValue field="websiteDisplay" label="Website" /></strong> and all wholesale, commercial, or export
        orders placed with <strong><LegalValue field="companyName" label="Company Name" /></strong> (SSM Reg. No.{' '}
        <LegalValue field="ssmNumber" label="SSM Registration Number" />), a company incorporated in{' '}
        <strong>{c.governingCountryEn}</strong>. By accessing this website or placing an order at checkout, you agree
        to be bound by these Terms &amp; Conditions, our <Link href="/refund-policy">Refund &amp; Return Policy</Link>,
        and our <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <nav className="lg-toc" aria-label="Table of contents">
        <p className="lg-toc-title">On this page</p>
        <ol>
          <li><a href="#en-scope">1. Scope &amp; Eligibility</a></li>
          <li><a href="#en-pricing">2. Pricing &amp; Currency</a></li>
          <li><a href="#en-orders">3. Orders, Availability &amp; Verification</a></li>
          <li><a href="#en-payment">4. Payment Methods via Fiuu</a></li>
          <li><a href="#en-shipping">5. Shipping, Export &amp; Import Duties</a></li>
          <li><a href="#en-returns">6. Returns, Cancellations &amp; Refunds</a></li>
          <li><a href="#en-ip">7. Intellectual Property &amp; Acceptable Use</a></li>
          <li><a href="#en-liability">8. Force Majeure &amp; Limitation of Liability</a></li>
          <li><a href="#en-law">9. Governing Law &amp; Jurisdiction</a></li>
          <li><a href="#en-contact">10. Amendments &amp; Contact Details</a></li>
        </ol>
      </nav>

      <section id="en-scope" className="lg-article-section">
        <h2>1. Scope &amp; Eligibility</h2>
        <p>
          {c.companyName} supplies edible vegetable oils (in commercial containers), grains and basic foodstuffs,
          agricultural inputs (fertilizers and crop protection products), and metal scrap commodities sold by metric
          ton (MT) or container for domestic and international trade.
        </p>
        <p>
          By placing an order, you confirm that you are legally authorized to enter into binding commercial agreements
          on behalf of yourself or your business entity, and that all customer, billing, and destination information
          you submit is accurate and complete.
        </p>
      </section>

      <section id="en-pricing" className="lg-article-section">
        <h2>2. Pricing &amp; Currency</h2>
        <ul>
          <li><strong>Checkout Currency:</strong> All online store prices and checkout totals are displayed and charged in <strong>{c.currencyNameEn}</strong>.</li>
          <li>If your bank card or account is denominated in another currency, your issuing bank or payment provider may apply its own foreign-exchange conversion rate and international transaction fees.</li>
          <li>Product prices are calculated strictly on our server based on the selected container size or weight (metric tons / kilograms) and current catalog pricing. Commodity prices are subject to market fluctuations and may be updated without prior notice prior to order confirmation.</li>
          <li>Unless explicitly itemized at checkout or in a signed proforma invoice, listed product prices exclude international ocean/air freight, marine insurance, destination customs duties, tariffs, import permits, and local taxes.</li>
        </ul>
      </section>

      <section id="en-orders" className="lg-article-section">
        <h2>3. Orders, Availability &amp; Verification</h2>
        <p>
          Every order submitted through our website constitutes an offer to purchase subject to verification and formal
          acceptance by {c.companyName}.
        </p>
        <ul>
          <li>All products are subject to stock availability, minimum order quantities (MOQ), and destination export eligibility.</li>
          <li>Orders undergo payment verification and commercial/export readiness review within an estimated <strong>{t.orderVerificationBusinessDays.value} {t.orderVerificationBusinessDays.unitEn}</strong> after payment confirmation.</li>
          <li>We reserve the right to decline, limit, or cancel an order if stock is unavailable, pricing/technical errors occur, destination sanctions or trade restrictions apply, or payment verification fails. If a paid order is declined by us, a full refund will be issued in accordance with our <Link href="/refund-policy">Refund &amp; Return Policy</Link>.</li>
        </ul>
      </section>

      <section id="en-payment" className="lg-article-section">
        <h2>4. Payment Methods via Fiuu</h2>
        <p>
          Online payments on our store are processed securely via the <strong>Fiuu</strong> (Razer Merchant Services)
          Hosted Payment Page in <strong>{c.currencyCode}</strong>.
        </p>
        <ul>
          <li>Available payment channels include credit and debit cards, FPX online banking, and supported e-wallets enabled on our Fiuu merchant account.</li>
          <li>You are redirected to Fiuu&apos;s secure payment page to complete payment. {c.companyName} does not view or store your full card details or online banking credentials.</li>
          <li>An order is confirmed only after our server receives and cryptographically verifies successful payment confirmation from Fiuu. Pending or failed payment attempts do not bind us to reserve stock or dispatch goods.</li>
        </ul>
      </section>

      <section id="en-shipping" className="lg-article-section">
        <h2>5. Shipping, Export &amp; Import Duties</h2>
        <p>
          Orders are coordinated and dispatched from <strong>{c.governingCountryEn}</strong> (or approved origin supply
          ports as agreed in writing for bulk export contracts).
        </p>
        <ul>
          <li><strong>Estimated Lead Times:</strong> Domestic deliveries within {c.governingCountryEn} typically take <strong>{t.domesticDeliveryBusinessDays.value} {t.domesticDeliveryBusinessDays.unitEn}</strong> after dispatch; international export shipments typically require <strong>{t.internationalShippingDays.value} {t.internationalShippingDays.unitEn}</strong> depending on destination port, vessel schedule, and customs clearance. All delivery dates are good-faith estimates and not guaranteed fixed deadlines unless expressly agreed in a signed contract.</li>
          <li><strong>Export &amp; Freight Coordination:</strong> For bulk tonnage or international destinations where freight is marked &ldquo;Quoted&rdquo; at checkout, our export team will confirm final logistics arrangements, shipping terms (e.g. FOB/CIF/EXW), and applicable freight charges with you prior to loading.</li>
          <li><strong>Import Duties, Taxes &amp; Permits:</strong> For all international shipments, the <strong>buyer / importer of record is solely responsible</strong> for destination import permits, agricultural/food import approvals, customs brokerage, import duties, tariffs, VAT/GST, destination port storage/demurrage, and local regulatory compliance unless expressly stated otherwise in writing.</li>
        </ul>
      </section>

      <section id="en-returns" className="lg-article-section">
        <h2>6. Returns, Cancellations &amp; Refunds</h2>
        <p>
          Inspection obligations, damage or shortage reporting windows, perishable-goods restrictions, custom-order
          exclusions, pre-dispatch cancellations, and refund timelines are governed by our{' '}
          <Link href="/refund-policy">Refund &amp; Return Policy</Link>, which forms an integral part of these Terms
          &amp; Conditions.
        </p>
      </section>

      <section id="en-ip" className="lg-article-section">
        <h2>7. Intellectual Property &amp; Acceptable Use</h2>
        <p>
          All logos, trademarks, product descriptions, photography, and website content on {c.websiteDisplay} are owned
          by or licensed to {c.companyName} and may not be copied, scraped, or reproduced for commercial purposes
          without our prior written consent. You agree not to misuse the website, attempt to manipulate pricing or
          checkout payloads, or interfere with site security.
        </p>
      </section>

      <section id="en-liability" className="lg-article-section">
        <h2>8. Force Majeure &amp; Limitation of Liability</h2>
        <ul>
          <li><strong>Force Majeure:</strong> {c.companyName} shall not be liable for any delay or failure in performance caused by events beyond our reasonable control, including port congestion, carrier delays, customs holds, export/import restrictions, natural disasters, strikes, wars, or upstream commodity supply disruptions.</li>
          <li><strong>Limitation of Liability:</strong> To the maximum extent permitted under Malaysian law, {c.companyName} shall not be liable for any indirect, incidental, consequential, or special damages, including loss of profit, business interruption, or downstream processing losses. Our maximum aggregate liability arising out of or relating to any order shall not exceed the total amount actually paid by you to {c.companyName} for the specific order giving rise to the claim.</li>
        </ul>
      </section>

      <section id="en-law" className="lg-article-section">
        <h2>9. Governing Law &amp; Jurisdiction</h2>
        <p>
          These Terms &amp; Conditions and any dispute or claim arising out of or in connection with them or any order
          placed on this website shall be governed by and construed in accordance with the laws of{' '}
          <strong>{c.governingCountryEn}</strong>. You irrevocably submit to the jurisdiction of the courts of{' '}
          <strong>{c.governingCountryEn}</strong>.
        </p>
      </section>

      <section id="en-contact" className="lg-article-section">
        <h2>10. Amendments &amp; Contact Details</h2>
        <p>
          We may update these Terms &amp; Conditions from time to time. The version published on this page with its
          &ldquo;Last updated&rdquo; date and version identifier applies to orders placed on or after that date. If you
          have questions regarding these Terms, please contact us:
        </p>
        <LegalContactCard lang="en" />
      </section>
    </>
  );

  const arContent = (
    <>
      <LegalMetaBar lang="ar" />
      <p className="lg-intro">
        تحكم هذه الشروط والأحكام استخدامك للموقع الإلكتروني{' '}
        <strong dir="ltr"><LegalValue field="websiteDisplay" label="Website" /></strong> وجميع طلبات الشراء بالجملة أو الطلبات
        التجارية أو التصديرية المقدّمة لدى شركة <strong><LegalValue field="companyName" label="Company Name" /></strong>{' '}
        (رقم تسجيل SSM: <span dir="ltr"><LegalValue field="ssmNumber" label="SSM Registration Number" /></span>)،
        المسجّلة في <strong>{c.governingCountryAr}</strong>. باستخدامك للموقع أو إتمامك للطلب في صفحة الدفع فإنك توافق
        على الالتزام بهذه الشروط والأحكام وبـ<Link href="/refund-policy">سياسة الإرجاع والاسترداد</Link> وبـ
        <Link href="/privacy">سياسة الخصوصية</Link>.
      </p>

      <nav className="lg-toc" aria-label="فهرس الصفحة">
        <p className="lg-toc-title">محتويات هذه الصفحة</p>
        <ol>
          <li><a href="#ar-scope">1. نطاق التطبيق والأهلية</a></li>
          <li><a href="#ar-pricing">2. الأسعار والعملة</a></li>
          <li><a href="#ar-orders">3. الطلبات والتوفر والتحقق والقبول</a></li>
          <li><a href="#ar-payment">4. طرق الدفع عبر بوابة Fiuu</a></li>
          <li><a href="#ar-shipping">5. الشحن والتصدير والرسوم والضرائب</a></li>
          <li><a href="#ar-returns">6. الإرجاع والإلغاء والاسترداد</a></li>
          <li><a href="#ar-ip">7. الملكية الفكرية والاستخدام المشروع</a></li>
          <li><a href="#ar-liability">8. القوة القاهرة وحدود المسؤولية</a></li>
          <li><a href="#ar-law">9. القانون الحاكم والاختصاص القضائي</a></li>
          <li><a href="#ar-contact">10. التعديلات وبيانات التواصل</a></li>
        </ol>
      </nav>

      <section id="ar-scope" className="lg-article-section">
        <h2>1. نطاق التطبيق والأهلية</h2>
        <p>
          تعمل {c.companyName} في توريد الزيوت النباتية الغذائية (بعبوات تجارية)، والحبوب والمواد الغذائية الأساسية،
          والمدخلات الزراعية (الأسمدة ومنتجات وقاية المحاصيل)، وسكراب المعادن بالطن المتري (MT) أو بالعبوات للتجارة
          المحلية والتصدير الدولي.
        </p>
        <p>
          بتقديمك للطلب فإنك تقرّ بأنك مخوّل قانونيًا لإبرام معاملات تجارية ملزمة باسمك أو باسم شركتك، وبأن جميع بيانات
          العميل والفوترة وعنوان التسليم المقدّمة صحيحة وكاملة.
        </p>
      </section>

      <section id="ar-pricing" className="lg-article-section">
        <h2>2. الأسعار والعملة</h2>
        <ul>
          <li><strong>عملة الدفع:</strong> تُعرض جميع أسعار المتجر الإلكتروني وتُحصَّل المدفوعات بعملة <strong>{c.currencyNameAr}</strong>.</li>
          <li>في حال كانت بطاقتك أو حسابك البنكي بعملة أخرى، قد يطبّق البنك المصدر لبطاقتك سعر الصرف الخاص به وأي رسوم تحويل دولي.</li>
          <li>تُحتسب الأسعار والإجماليات حصريًا في خادم المتجر وفق حجم العبوة أو الوزن (طن متري / كيلوغرام) وقائمة الأسعار السارية. تخضع أسعار السلع لتقلبات السوق ويمكن تحديثها قبل تأكيد الطلب.</li>
          <li>ما لم يُذكر خلاف ذلك صراحةً في ملخص الدفع أو في فاتورة مبدئية موقّعة، لا تشمل الأسعار المعروضة الشحن البحري أو الجوي الدولي أو التأمين البحري أو الرسوم الجمركية أو تصاريح الاستيراد أو الضرائب المحلية في بلد الوصول.</li>
        </ul>
      </section>

      <section id="ar-orders" className="lg-article-section">
        <h2>3. الطلبات والتوفر والتحقق والقبول</h2>
        <p>
          يُعدّ كل طلب يُقدَّم عبر الموقع عرضًا للشراء ويخضع للتحقق والقبول الرسمي من قِبل {c.companyName}.
        </p>
        <ul>
          <li>تخضع جميع المنتجات لتوفر المخزون والحد الأدنى لكمية الطلب (MOQ) وأهلية التصدير إلى دولة الوجهة.</li>
          <li>يخضع الطلب للتحقق من الدفع ومراجعة الجاهزية التجارية والتصديرية خلال مدة تقديرية تبلغ <strong>{t.orderVerificationBusinessDays.value} {t.orderVerificationBusinessDays.unitAr}</strong> من تأكيد الدفع.</li>
          <li>نحتفظ بحق رفض أو تقييد أو إلغاء أي طلب في حال نفاد المخزون أو حدوث خطأ تقني/تسعيري أو وجود قيود تصدير/عقوبات على الوجهة أو فشل التحقق من الدفع. وعند رفض طلب مدفوع من جهتنا يتم رد المبلغ بالكامل وفق <Link href="/refund-policy">سياسة الإرجاع والاسترداد</Link>.</li>
        </ul>
      </section>

      <section id="ar-payment" className="lg-article-section">
        <h2>4. طرق الدفع عبر بوابة Fiuu</h2>
        <p>
          تُعالَج المدفوعات الإلكترونية في متجرنا بأمان عبر صفحة الدفع المستضافة لبوابة <strong>Fiuu</strong>{' '}
          (Razer Merchant Services) بعملة <strong>{c.currencyCode}</strong>.
        </p>
        <ul>
          <li>تشمل القنوات المتاحة بطاقات الائتمان والخصم، والتحويل المصرفي عبر FPX، والمحافظ الإلكترونية المفعّلة في حسابنا لدى Fiuu.</li>
          <li>يتم تحويلك إلى صفحة Fiuu الآمنة لإتمام الدفع، ولا تطلع {c.companyName} على بيانات بطاقتك الكاملة أو بيانات دخولك المصرفي ولا تخزّنها.</li>
          <li>لا يُعدّ الطلب مؤكدًا إلا بعد استلام خادمنا لإشعار الدفع الناجح والتحقق التشفيري منه من بوابة Fiuu.</li>
        </ul>
      </section>

      <section id="ar-shipping" className="lg-article-section">
        <h2>5. الشحن والتصدير والرسوم والضرائب</h2>
        <p>
          تُنسَّق الشحنات وتُرسَل من <strong>{c.governingCountryAr}</strong> (أو من موانئ منشأ معتمدة وفق الاتفاق
          الخطي لعقود التصدير بالجملة).
        </p>
        <ul>
          <li><strong>مدد التوصيل التقديرية:</strong> يستغرق التسليم المحلي داخل {c.governingCountryAr} عادةً <strong>{t.domesticDeliveryBusinessDays.value} {t.domesticDeliveryBusinessDays.unitAr}</strong> بعد الشحن، فيما تستغرق الشحنات التصديرية الدولية عادةً <strong>{t.internationalShippingDays.value} {t.internationalShippingDays.unitAr}</strong> حسب ميناء الوصول وجدول السفن والتخليص الجمركي. جميع المدد تقديرية وليست مواعيد قطعية ما لم يُتفق على ذلك خطيًا.</li>
          <li><strong>تنسيق الشحن التصديري:</strong> بالنسبة للكميات التجارية أو الوجهات الدولية التي يظهر الشحن فيها &laquo;حسب التسعير&raquo;، يتواصل فريق التصدير معنا معك لتأكيد شروط التسليم (مثل FOB/CIF/EXW) وتكاليف الشحن النهائية قبل التحميل.</li>
          <li><strong>الرسوم الجمركية والضرائب والتصاريح:</strong> يتحمل <strong>المشتري / جهة الاستيراد وحدها</strong> مسؤولية الحصول على تصاريح الاستيراد والموافقات الغذائية أو الزراعية وإجراءات التخليص الجمركي وكافة الرسوم الجمركية والتعريفات وضريبة القيمة المضافة/المبيعات المحلية ورسوم التخزين أو الأرضيات في ميناء الوصول، ما لم يُتفق خطيًا على خلاف ذلك.</li>
        </ul>
      </section>

      <section id="ar-returns" className="lg-article-section">
        <h2>6. الإرجاع والإلغاء والاسترداد</h2>
        <p>
          تخضع التزامات الفحص ومهل الإبلاغ عن التلف أو النقص وقيود المنتجات الغذائية القابلة للتلف والمنتجات المخصصة
          وإلغاء الطلبات ومهل الاسترداد لأحكام <Link href="/refund-policy">سياسة الإرجاع والاسترداد</Link>، التي تُعدّ
          جزءًا لا يتجزأ من هذه الشروط والأحكام.
        </p>
      </section>

      <section id="ar-ip" className="lg-article-section">
        <h2>7. الملكية الفكرية والاستخدام المشروع</h2>
        <p>
          جميع الشعارات والعلامات التجارية وأوصاف المنتجات والصور ومحتوى الموقع مملوكة لشركة {c.companyName} أو مرخّصة
          لها، ويُحظر نسخها أو إعادة استخدامها تجاريًا دون إذن خطي مسبق. كما يلتزم المستخدم بعدم إساءة استخدام الموقع
          أو محاولة التلاعب بالأسعار أو بيانات الطلبات أو الإضرار بأمن المنصة.
        </p>
      </section>

      <section id="ar-liability" className="lg-article-section">
        <h2>8. القوة القاهرة وحدود المسؤولية</h2>
        <ul>
          <li><strong>القوة القاهرة:</strong> لا تتحمل {c.companyName} المسؤولية عن أي تأخير أو إخفاق في التنفيذ ناتج عن ظروف خارجة عن إرادتنا المعقولة، بما في ذلك ازدحام الموانئ أو تأخر خطوط الشحن أو إجراءات الجمارك أو قيود التصدير والاستيراد أو الكوارث الطبيعية أو الاضطرابات في سلاسل الإمداد.</li>
          <li><strong>حدود المسؤولية:</strong> إلى أقصى حد يسمح به القانون الماليزي، لا تتحمل {c.companyName} مسؤولية أي أضرار غير مباشرة أو تبعية أو خاصة، بما في ذلك فوات الربح أو توقف الأعمال. وفي جميع الأحوال لا يتجاوز الحد الأقصى لمسؤوليتنا الإجمالية عن أي طلب المبلغ الإجمالي المدفوع فعليًا من قِبل المشتري عن ذلك الطلب.</li>
        </ul>
      </section>

      <section id="ar-law" className="lg-article-section">
        <h2>9. القانون الحاكم والاختصاص القضائي</h2>
        <p>
          تخضع هذه الشروط والأحكام وأي نزاع أو مطالبة تنشأ عنها أو تتعلق بها أو بأي طلب مقدّم عبر هذا الموقع لقوانين{' '}
          <strong>{c.governingCountryAr}</strong> وتُفسَّر وفقًا لها، وتختص محاكم{' '}
          <strong>{c.governingCountryAr}</strong> بالنظر في أي نزاع ينشأ عنها.
        </p>
      </section>

      <section id="ar-contact" className="lg-article-section">
        <h2>10. التعديلات وبيانات التواصل</h2>
        <p>
          يجوز لنا تحديث هذه الشروط والأحكام من وقت لآخر، ويُطبَّق الإصدار المنشور في هذه الصفحة بتاريخ التحديث ورقم
          الإصدار على الطلبات المقدّمة من ذلك التاريخ فصاعدًا. لأي استفسارات يرجى التواصل معنا عبر:
        </p>
        <LegalContactCard lang="ar" />
      </section>
    </>
  );

  return (
    <LegalShell
      pageKey="terms"
      activeHref="/terms"
      content={locale === 'ar' ? arContent : enContent}
    />
  );
}

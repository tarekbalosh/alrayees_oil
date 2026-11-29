import LegalShell, { LegalContactCard, LegalMetaBar, LegalValue } from '../../../components/legal/LegalShell';
import { COMPANY_LEGAL_CONFIG, POLICY_TIMELINES } from '../../../config/legal.js';

export const metadata = {
  title: 'Refund & Return Policy | Al Rayees SDN BHD',
  description:
    'Refund, return, inspection, and order cancellation policy for wholesale vegetable oils, grains, foodstuffs, agricultural inputs, and metal scrap supplied by Al Rayees SDN BHD (Malaysia).',
  alternates: { canonical: `${COMPANY_LEGAL_CONFIG.websiteUrl}/refund-policy` },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    title: 'Refund & Return Policy | Al Rayees SDN BHD',
    description:
      'Inspection, damage reporting, cancellation, and refund terms for B2B and export orders placed with Al Rayees SDN BHD.',
    url: `${COMPANY_LEGAL_CONFIG.websiteUrl}/refund-policy`,
    siteName: COMPANY_LEGAL_CONFIG.companyName,
  },
};

export default function RefundPolicyPage() {
  const c = COMPANY_LEGAL_CONFIG;
  const t = POLICY_TIMELINES;

  const enContent = (
    <>
      <LegalMetaBar lang="en" />
      <p className="lg-intro">
        This Refund &amp; Return Policy applies to all wholesale, commercial, and export purchases placed through{' '}
        <strong><LegalValue field="websiteDisplay" label="Website" /></strong> with{' '}
        <strong><LegalValue field="companyName" label="Company Name" /></strong> (SSM Reg. No.{' '}
        <LegalValue field="ssmNumber" label="SSM Registration Number" />). Because we supply bulk and packaged
        foodstuffs, edible vegetable oils, agricultural inputs, and industrial scrap commodities, returns and refunds
        follow strict inspection, food-safety, and export-trade procedures.
      </p>

      <nav className="lg-toc" aria-label="Table of contents">
        <p className="lg-toc-title">On this page</p>
        <ol>
          <li><a href="#en-inspection">1. Inspection Upon Receipt</a></li>
          <li><a href="#en-reporting">2. Reporting Damage, Shortage, or Wrong Goods</a></li>
          <li><a href="#en-perishable">3. Perishable &amp; Food-Grade Products</a></li>
          <li><a href="#en-custom">4. Custom &amp; Made-to-Order Goods</a></li>
          <li><a href="#en-cancellation">5. Order Cancellations Before Dispatch</a></li>
          <li><a href="#en-refund-method">6. Refund Method &amp; Processing Timeline</a></li>
          <li><a href="#en-shipping-costs">7. Return Shipping &amp; Freight Responsibility</a></li>
          <li><a href="#en-contact">8. How to Submit a Claim</a></li>
        </ol>
      </nav>

      <section id="en-inspection" className="lg-article-section">
        <h2>1. Inspection Upon Receipt</h2>
        <p>
          Buyers (or their authorized warehouse staff, freight forwarders, or port agents) must inspect all delivered
          containers, pallets, drums, bags, or bulk lots immediately upon receipt at the delivery address or designated
          discharge port.
        </p>
        <ul>
          <li>Verify container/seal integrity, package count, weight or volume, and product labelling against the packing list and order confirmation.</li>
          <li>Note any visible damage, leakage, broken seals, contamination, or quantity shortage directly on the delivery order, carrier receipt, or Bill of Lading before signing.</li>
          <li>Retain all original packaging, batch labels, and shipping documents until any claim is fully resolved.</li>
        </ul>
      </section>

      <section id="en-reporting" className="lg-article-section">
        <h2>2. Reporting Damage, Shortage, or Wrong Goods</h2>
        <p>
          If your shipment arrives damaged, leaking, short in quantity, contaminated, or contains an incorrect product
          or container size, you must notify us in writing within{' '}
          <strong>{t.damageReportHours.value} {t.damageReportHours.unitEn}</strong> of delivery or port release. For
          eligible non-perishable industrial or agricultural products with verified manufacturing or specification
          defects not visible on outer packaging, claims must be submitted within{' '}
          <strong>{t.returnClaimDays.value} {t.returnClaimDays.unitEn}</strong> of delivery.
        </p>
        <p>Every claim must include the following supporting documentation:</p>
        <ul>
          <li>Your order number (e.g. <code>AR-YYYYMMDD-XXXXXX</code>) and payment reference.</li>
          <li>Clear, timestamped photographs or videos showing the outer packaging, seals, batch/lot codes, and the affected goods.</li>
          <li>A copy of the signed delivery note, Bill of Lading, packing list, or independent surveyor/inspection report (for containerized or bulk export shipments).</li>
          <li>A written summary stating the affected quantity and whether you are requesting replacement, credit, or refund.</li>
        </ul>
      </section>

      <section id="en-perishable" className="lg-article-section">
        <h2>3. Perishable &amp; Food-Grade Products</h2>
        <p>
          For health, hygiene, and food-safety reasons, edible vegetable oils (soybean, palm, sunflower, corn, canola,
          and olive oils) and grains or basic foodstuffs (rice, wheat, beans, lentils, tea, coffee, sugar, and salt)
          are <strong>not eligible for return or refund for change of mind, buyer ordering error, or improper storage
          after delivery</strong>.
        </p>
        <p>
          Returns, replacements, or refunds for perishable and food-grade goods are accepted <strong>only</strong> if:
        </p>
        <ul>
          <li>The wrong product, grade, or container size was dispatched by {c.companyName};</li>
          <li>The product has a verified quality defect or contamination present prior to handover; or</li>
          <li>The shipment suffered physical damage or leakage attributable to our packing or carrier arrangement prior to risk transfer.</li>
        </ul>
        <p>
          Returned food-grade items (where physical return is approved) must remain unopened, uncontaminated, and in
          their original sealed containers.
        </p>
      </section>

      <section id="en-custom" className="lg-article-section">
        <h2>4. Custom &amp; Made-to-Order Goods</h2>
        <div className="lg-callout">
          <strong>Non-Returnable Notice:</strong> Products that are custom-manufactured, specially blended,
          private-labelled, custom-packaged to buyer specifications, or specially sourced/allocated to order are
          strictly <strong>non-returnable and non-refundable</strong> once production, custom packing, or dedicated
          procurement has commenced, except where the delivered goods are proven to be defective or materially
          non-conforming to the written order specification.
        </div>
      </section>

      <section id="en-cancellation" className="lg-article-section">
        <h2>5. Order Cancellations Before Dispatch</h2>
        <p>
          You may request an order cancellation in writing within{' '}
          <strong>{t.cancellationBeforeDispatchHours.value} {t.cancellationBeforeDispatchHours.unitEn}</strong> of
          payment confirmation, provided the order has not yet been packed for export, loaded, handed over to a carrier,
          or submitted for export customs clearance.
        </p>
        <ul>
          <li>Once goods have been dispatched or export loading has begun, orders cannot be cancelled and are handled under the return/claim rules above.</li>
          <li>Approved pre-dispatch cancellations are refunded less any non-recoverable payment gateway charges, bank fees, or third-party logistics/documentation costs already incurred on your behalf.</li>
          <li>{c.companyName} reserves the right to cancel and fully refund any order that cannot be fulfilled due to stock unavailability, destination restrictions, or payment/compliance verification failure.</li>
        </ul>
      </section>

      <section id="en-refund-method" className="lg-article-section">
        <h2>6. Refund Method &amp; Processing Timeline</h2>
        <p>
          All refunds are issued in the original transaction currency (<strong>{c.currencyNameEn}</strong>) after our
          written confirmation that your cancellation or claim has been approved and, where applicable, after returned
          goods have been received and inspected.
        </p>
        <ul>
          <li><strong>Refund method:</strong> Refunds are returned to the <strong>original payment method</strong> used via Fiuu (credit/debit card, FPX, or e-wallet). Where a payment channel does not support automated reversal or requires manual settlement, the refund will be remitted by verified bank transfer to the buyer&apos;s designated corporate or personal bank account.</li>
          <li><strong>Processing time:</strong> Approved refunds are processed within <strong>{t.refundProcessingBusinessDays.value} {t.refundProcessingBusinessDays.unitEn}</strong> from the date of written refund approval. Actual posting dates depend on your card issuer, bank, or e-wallet provider.</li>
          <li>For partial shortages or verified partial defects, we may agree with you on a pro-rata refund, credit note, or replacement shipment for the affected quantity only.</li>
        </ul>
      </section>

      <section id="en-shipping-costs" className="lg-article-section">
        <h2>7. Return Shipping &amp; Freight Responsibility</h2>
        <ul>
          <li><strong>Our error or verified defect:</strong> If a return or replacement is approved because we shipped the wrong item or the goods were defective/damaged due to our fault, {c.companyName} will bear or reimburse reasonable pre-approved return freight and redelivery costs.</li>
          <li><strong>Other approved returns:</strong> In any other case where a return is exceptionally approved in writing, all return shipping, freight, insurance, customs re-export charges, and handling costs are borne solely by the buyer, and original outbound shipping charges are non-refundable.</li>
          <li>Do not ship goods back to our office or warehouse without prior written Return Authorization and return-warehouse instructions from our team.</li>
        </ul>
      </section>

      <section id="en-contact" className="lg-article-section">
        <h2>8. How to Submit a Claim</h2>
        <p>
          To request an order cancellation, report a shipment issue, or initiate a refund/return review, please contact
          our team using the details below and quote your order number:
        </p>
        <LegalContactCard lang="en" emailField="refundEmail" />
      </section>
    </>
  );

  const arContent = (
    <>
      <LegalMetaBar lang="ar" />
      <p className="lg-intro">
        تنطبق سياسة الإرجاع والاسترداد هذه على جميع طلبات الشراء بالجملة والطلبات التجارية وطلبات التصدير المقدّمة عبر{' '}
        <strong><LegalValue field="websiteDisplay" label="Website" /></strong> لدى شركة{' '}
        <strong><LegalValue field="companyName" label="Company Name" /></strong> (رقم تسجيل SSM:{' '}
        <span dir="ltr"><LegalValue field="ssmNumber" label="SSM Registration Number" /></span>). ونظرًا لطبيعة نشاطنا
        في توريد الزيوت النباتية الغذائية والحبوب والمواد الغذائية والمدخلات الزراعية وسكراب المعادن بالطن أو بعبوات
        تجارية، تخضع طلبات الإرجاع والاسترداد لإجراءات فحص وسلامة غذائية وشحن تصديري محددة وواضحة.
      </p>

      <nav className="lg-toc" aria-label="فهرس الصفحة">
        <p className="lg-toc-title">محتويات هذه الصفحة</p>
        <ol>
          <li><a href="#ar-inspection">1. فحص الشحنة عند الاستلام</a></li>
          <li><a href="#ar-reporting">2. الإبلاغ عن التلف أو النقص أو المنتج الخاطئ</a></li>
          <li><a href="#ar-perishable">3. المواد الغذائية والسلع القابلة للتلف</a></li>
          <li><a href="#ar-custom">4. المنتجات المخصصة أو المصنّعة حسب الطلب</a></li>
          <li><a href="#ar-cancellation">5. إلغاء الطلب قبل الشحن</a></li>
          <li><a href="#ar-refund-method">6. طريقة وموعد الاسترداد</a></li>
          <li><a href="#ar-shipping-costs">7. من يتحمل تكاليف الشحن والإرجاع</a></li>
          <li><a href="#ar-contact">8. كيفية تقديم طلب استرداد أو إرجاع</a></li>
        </ol>
      </nav>

      <section id="ar-inspection" className="lg-article-section">
        <h2>1. فحص الشحنة عند الاستلام</h2>
        <p>
          يلتزم المشتري (أو ممثله المفوّض في المستودع أو وكيل الشحن أو الميناء) بفحص الشحنة فور استلامها في عنوان
          التسليم أو ميناء التفريغ المحدد.
        </p>
        <ul>
          <li>التحقق من سلامة العبوات والأختام وعدد الوحدات والوزن أو الحجم ومطابقة الملصقات لقائمة التعبئة وتأكيد الطلب.</li>
          <li>تدوين أي تلف ظاهر أو تسريب أو كسر في الأختام أو نقص في الكمية مباشرةً على إشعار التسليم أو بوليصة الشحن قبل التوقيع.</li>
          <li>الاحتفاظ بجميع العبوات الأصلية وملصقات التشغيلات ومستندات الشحن لحين البت النهائي في المطالبة.</li>
        </ul>
      </section>

      <section id="ar-reporting" className="lg-article-section">
        <h2>2. الإبلاغ عن التلف أو النقص أو المنتج الخاطئ</h2>
        <p>
          في حال وصول الشحنة تالفة أو بها تسريب أو نقص في الكمية أو تلوث أو منتج/حجم عبوة مختلف عن المطلوب، يجب
          إبلاغنا خطيًا خلال <strong>{t.damageReportHours.value} {t.damageReportHours.unitAr}</strong> من تاريخ
          الاستلام أو الإفراج الجمركي. وبالنسبة للمنتجات غير القابلة للتلف التي يظهر بها عيب تصنيعي أو مخالفة
          للمواصفات غير ظاهرة خارجيًا، يجب تقديم المطالبة خلال{' '}
          <strong>{t.returnClaimDays.value} {t.returnClaimDays.unitAr}</strong> من الاستلام.
        </p>
        <p>يجب إرفاق المستندات التالية مع كل مطالبة:</p>
        <ul>
          <li>رقم الطلب (مثل <code dir="ltr">AR-YYYYMMDD-XXXXXX</code>) ومرجع الدفع.</li>
          <li>صور واضحة أو مقاطع فيديو مؤرخة تُظهر التغليف الخارجي والأختام وأرقام التشغيلات والأضرار أو الخطأ.</li>
          <li>نسخة من إشعار التسليم الموقّع أو بوليصة الشحن أو قائمة التعبئة أو تقرير فحص مستقل (للشحنات التصديرية والحاويات).</li>
          <li>وصف خطي للكمية المتأثرة وهل المطلوب استبدال أم رصيد دائن أم استرداد مالي.</li>
        </ul>
      </section>

      <section id="ar-perishable" className="lg-article-section">
        <h2>3. المواد الغذائية والسلع القابلة للتلف</h2>
        <p>
          لأسباب تتعلق بالصحة وسلامة الغذاء، فإن الزيوت النباتية الغذائية (فول الصويا، النخيل، دوار الشمس، الذرة،
          الكانولا، الزيتون) والحبوب والمواد الغذائية الأساسية (الأرز، القمح، البقوليات، العدس، الشاي، القهوة، السكر،
          الملح) <strong>غير قابلة للإرجاع أو الاسترداد بسبب تغيير الرأي أو خطأ المشتري في الطلب أو سوء التخزين بعد
          الاستلام</strong>.
        </p>
        <p>يُقبل الإرجاع أو الاستبدال أو الاسترداد للمواد الغذائية القابلة للتلف <strong>فقط</strong> في الحالات التالية:</p>
        <ul>
          <li>إرسال منتج أو درجة جودة أو حجم عبوة خاطئ من قِبل {c.companyName}؛</li>
          <li>وجود عيب جودة أو تلوث مثبَت نشأ قبل التسليم؛ أو</li>
          <li>تلف مادي أو تسريب أثناء الشحن ناتج عن تغليفنا أو ترتيب الشحن التابع لنا قبل انتقال المخاطر.</li>
        </ul>
        <p>في حال الموافقة على إرجاع منتجات غذائية فعليًا، يجب أن تبقى غير مفتوحة وفي عبواتها الأصلية المختومة.</p>
      </section>

      <section id="ar-custom" className="lg-article-section">
        <h2>4. المنتجات المخصصة أو المصنّعة حسب الطلب</h2>
        <div className="lg-callout">
          <strong>تنويه مهم:</strong> المنتجات المصنّعة حسب الطلب، أو المخلوطة بمواصفات خاصة، أو المعبأة بعلامة
          تجارية خاصة للمشتري (Private Label)، أو المخصّصة/المشتراة خصيصًا لتنفيذ طلب معيّن تكون{' '}
          <strong>غير قابلة للإرجاع أو الاسترداد نهائيًا</strong> بمجرد بدء التصنيع أو التعبئة المخصصة أو التخصيص،
          باستثناء حالات ثبوت عيب جوهري أو مخالفة واضحة للمواصفات المتفق عليها خطيًا.
        </div>
      </section>

      <section id="ar-cancellation" className="lg-article-section">
        <h2>5. إلغاء الطلب قبل الشحن</h2>
        <p>
          يمكنك طلب إلغاء الطلب خطيًا خلال{' '}
          <strong>{t.cancellationBeforeDispatchHours.value} {t.cancellationBeforeDispatchHours.unitAr}</strong> من تأكيد
          الدفع، بشرط ألا يكون الطلب قد تم تجهيزه للشحن أو تحميله أو تسليمه لشركة الشحن أو تقديمه للتخليص التصديري.
        </p>
        <ul>
          <li>بعد بدء الشحن أو التحميل التصديري لا يمكن إلغاء الطلب وتُطبَّق أحكام الفحص والمطالبات أعلاه.</li>
          <li>تُسترد مبالغ الإلغاء المقبول قبل الشحن بعد خصم أي رسوم بوابة دفع غير مستردة أو رسوم بنكية أو تكاليف لوجستية/مستندات تم تكبّدها فعليًا لصالح الطلب.</li>
          <li>تحتفظ {c.companyName} بحق إلغاء أي طلب واسترداد قيمته بالكامل في حال عدم توفر المخزون أو وجود قيود على الوجهة أو عدم اجتياز التحقق من الدفع أو الامتثال.</li>
        </ul>
      </section>

      <section id="ar-refund-method" className="lg-article-section">
        <h2>6. طريقة وموعد الاسترداد</h2>
        <p>
          تُنفَّذ جميع عمليات الاسترداد بعملة المعاملة الأصلية (<strong>{c.currencyNameAr}</strong>) بعد موافقتنا الخطية
          على الإلغاء أو المطالبة، وبعد استلام وفحص البضاعة المرتجعة عند الاقتضاء.
        </p>
        <ul>
          <li><strong>وسيلة الاسترداد:</strong> يُعاد المبلغ إلى <strong>وسيلة الدفع الأصلية</strong> المستخدمة عبر بوابة Fiuu (بطاقة ائتمان/خصم أو FPX أو محفظة إلكترونية). وفي حال عدم دعم القناة للاسترداد الآلي، يتم الاسترداد عبر تحويل مصرفي موثّق إلى الحساب البنكي المعتمد للمشتري.</li>
          <li><strong>مدة المعالجة:</strong> تُعالج المبالغ المستردة المعتمدة خلال <strong>{t.refundProcessingBusinessDays.value} {t.refundProcessingBusinessDays.unitAr}</strong> من تاريخ الموافقة الخطية على الاسترداد، وقد تختلف مدة ظهور المبلغ في كشف الحساب حسب البنك أو مزود البطاقة.</li>
          <li>في حالات النقص الجزئي أو العيب الجزئي المثبَت، يمكن الاتفاق على استرداد نسبي أو إشعار دائن أو شحن بديل للكمية المتأثرة فقط.</li>
        </ul>
      </section>

      <section id="ar-shipping-costs" className="lg-article-section">
        <h2>7. من يتحمل تكاليف الشحن والإرجاع</h2>
        <ul>
          <li><strong>عند الخطأ أو العيب من جهتنا:</strong> تتحمل {c.companyName} (أو تعوّض) تكاليف شحن الإرجاع وإعادة الشحن المعتمدة مسبقًا إذا كان السبب خطأً في التوريد أو عيبًا مثبَتًا من جانبنا.</li>
          <li><strong>حالات الإرجاع الاستثنائية الأخرى:</strong> إذا تمت الموافقة خطيًا بشكل استثنائي على إرجاع لأسباب لا تعود لخطأ منا، يتحمل المشتري كامل تكاليف شحن الإرجاع والتأمين والرسوم الجمركية والمناولة، ولا تُسترد رسوم الشحن الأصلية.</li>
          <li>يرجى عدم شحن أي بضاعة مرتجعة قبل الحصول على موافقة إرجاع خطية وتعليمات المستودع من فريقنا.</li>
        </ul>
      </section>

      <section id="ar-contact" className="lg-article-section">
        <h2>8. كيفية تقديم طلب استرداد أو إرجاع</h2>
        <p>
          لطلب إلغاء أو الإبلاغ عن تلف/نقص أو تقديم مطالبة استرداد، تواصل معنا مع ذكر رقم الطلب عبر بيانات التواصل
          التالية:
        </p>
        <LegalContactCard lang="ar" emailField="refundEmail" />
      </section>
    </>
  );

  return (
    <LegalShell
      title="Refund & Return Policy"
      subtitle="Clear inspection, cancellation, return, and refund procedures for wholesale and export orders."
      crumbLabel="Refund & Return Policy"
      activeHref="/refund-policy"
      enContent={enContent}
      arContent={arContent}
    />
  );
}

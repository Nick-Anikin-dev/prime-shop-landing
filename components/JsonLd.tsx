import { LEGAL } from "@/lib/legal";
import { FAQ_ITEMS } from "@/lib/faq";
import { EXTRA_EMPLOYEE_PRICE, EXTRA_STORE_PRICE, PLAN_PRICING } from "@/lib/pricing";

type JsonLdProps = {
  data: Record<string, unknown> | Record<string, unknown>[];
};

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Prime Shop",
    url: LEGAL.site,
    email: LEGAL.email,
    telephone: LEGAL.phone,
    logo: `${LEGAL.site}/img/android-chrome-192x192.png`,
    description:
      "Облачная программа учёта для розничного магазина в Беларуси: касса, товары, склад и аналитика.",
    founder: {
      "@type": "Person",
      name: "Николай Аникин",
    },
    address: {
      "@type": "PostalAddress",
      addressCountry: "BY",
    },
  };
}

export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Prime Shop",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: LEGAL.site,
    description:
      "Программа учёта для розничного магазина: онлайн-касса, склад, товары, аналитика и отчёты в браузере. Цены в BYN, 30 дней бесплатно.",
    offers: (["basic", "maximum"] as const).map((code) => {
      const plan = PLAN_PRICING[code];

      return {
        "@type": "Offer",
        name: `Тариф «${plan.name}»`,
        price: String(plan.basePrice),
        priceCurrency: "BYN",
        description: `Включено ${plan.includedLabel}; доп. магазин +${EXTRA_STORE_PRICE} BYN/мес и +1 сотрудник бесплатно, доп. сотрудник +${EXTRA_EMPLOYEE_PRICE} BYN/мес`,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: String(plan.basePrice),
          priceCurrency: "BYN",
          unitCode: "MON",
          referenceQuantity: {
            "@type": "QuantitativeValue",
            value: 1,
            unitCode: "MON",
          },
        },
      };
    }),
    inLanguage: "ru",
    provider: {
      "@type": "Organization",
      name: "Prime Shop",
      url: LEGAL.site,
    },
  };
}

export function faqPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

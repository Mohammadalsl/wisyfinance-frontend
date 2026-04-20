// Arabic UI copy - centralized to prevent encoding corruption
export const copy = {
  nav: {
    features: "الميزات",
    traderFinancing: "تمويل المتداول",
    faq: "الأسئلة",
    contactUs: "اتصل بنا",
    traderLogin: "دخول متداول",
    partnerLogin: "دخول شريك",
    applyForFunding: "قدّم على التمويل",
  },
  home: {
    badges: {
      noInterest: "0% فوائد",
      flexiblePayment: "سداد مرن",
      platformLink: "ربط منصة",
    },
    hero: {
      title: "تمويل المتداولين بسهولة وثقة",
      description:
        "سجّل كمتداول واطلب تمويل لحظي، أو سجّل منصتك كشريك وابدأ التكامل عبر مفاتيح API و Webhooks.",
      buttons: {
        startAsTrader: "ابدأ كمتداول",
        registerPartner: "سجّل منصة شريكة",
        exploreFeatures: "استكشف الميزات",
      },
      stats: {
        noInterest: "بدون فوائد",
        tradesCount: "عدد الصفقات المتداولة",
        marketSize: "حجم السوق",
      },
    },
    heroBanner: {
      eyebrow: "تطبيق ويسي فاينانس",
      title: "موّل تداولك بسرعة ووضوح",
      description:
        "ويسي فاينانس يوفّر تجربة تمويل ذكية وسلسة للمتداولين مع واجهة حديثة وربط سريع مع المنصات المالية.",
      primaryCta: "حمّل تطبيق ويسي فاينانس للآيفون",
      secondaryCta: "تعرّف أكثر",
    },
    calculator: {
      title: "حساب التمويل",
      amount: "المبلغ (SAR)",
      installments: "عدد الأقساط",
      installmentOne: "قسط واحد",
      installmentTwo: "قسطان",
      installmentFour: "4 أقساط",
      installmentSix: "6 أقساط",
      /** @deprecated use installmentPerPeriod — kept for compatibility */
      paymentValue: "مبلغ كل قسط",
      installmentPerPeriod: "مبلغ كل قسط",
      oneTimeAdminFee: "رسوم إدارية لمرة واحدة",
      oneTimeFeeDetail: "نسبة من أصل المبلغ — ليست شهرية ولا فائدة",
      totalPayable: "الإجمالي المستحق",
      installmentExplainer: "يُقسَّم الإجمالي المستحق بالتساوي على عدد الأقساط.",
      noInterestOnInstallments: "بدون فائدة على أقساط السداد",
      serviceFeePaidUpfrontNote: "رسوم الخدمة تُحسب مرة واحدة على مبلغ التمويل الأصلي.",
      submit: "قدّم الآن",
    },
    marketStats: {
      title: "إحصائيات السوق",
      market: "السوق",
      trades24h: "عدد الصفقات (24 ساعة)",
      volumeSar24h: "حجم التداول (24 ساعة) — ر.س",
      dataSource: "المصدر:",
      sourceLink: "عرض المصدر",
    },
    features: {
      title: "الميزات",
      riskAssessment: {
        title: "تقييم مخاطر فوري",
        description:
          "تحليل سلوك المتداول وربط المنصة لتقدير المخاطر بسرعة ودقة.",
      },
      noInterest: {
        title: "بدون فوائد",
        description:
          "بدون فوائد على أقساط السداد. رسوم خدمة إدارية تُحسب مرة واحدة على مبلغ التمويل الأصلي (ليست شهرية).",
      },
      flexiblePayment: {
        title: "سداد مرن",
        description: "خطط سداد مرنة تناسب احتياجك، بدون فوائد.",
      },
    },
    faq: {
      title: "الأسئلة الشائعة",
      questions: {
        hasInterest: {
          question: "هل توجد فوائد؟",
          answer:
            "لا — لا فوائد على أقساط السداد. توجد رسوم خدمة إدارية تُحسب مرة واحدة على مبلغ التمويل الأصلي (ليست شهرية ولا متكررة).",
        },
        serviceFee: {
          question: "كيف تُحسب رسوم الخدمة؟",
          answer:
            "نسبة واحدة من أصل مبلغ التمويل، تُفرض مرة واحدة عند إنشاء الطلب. الإجمالي المستحق (المبلغ + الرسوم) يُقسَّم بالتساوي على عدد الأقساط التي تختارها.",
        },
        approvalTime: {
          question: "كم تستغرق الموافقة؟",
          answer:
            "يعتمد على التحقق والبيانات، غالباً بشكل سريع.",
        },
        paymentMethod: {
          question: "كيف يتم السداد؟",
          answer:
            "يُقسَّم الإجمالي المستحق (مبلغ التمويل + رسوم الخدمة لمرة واحدة) على عدد الأقساط التي تختارها. لا فوائد على أقساط السداد.",
        },
      },
    },
  },
} as const;

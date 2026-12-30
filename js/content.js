/*
  ВЕСЬ КОНТЕНТ САЙТА - ЗДЕСЬ.
  Поля вида { ru: "...", en: "..." } переключаются кнопкой RU/EN.
  Картинки: положите файл в assets/ и впишите путь в image.
*/
window.CONTENT = {
  name: "soulyix",
  defaultLang: "ru",

  ui: {
    title:   { ru: "soulyix", en: "soulyix" },
    about:   { ru: "Обо мне", en: "About" },
    projects: { ru: "Проекты", en: "Projects" },
    stack:   { ru: "Стек", en: "Stack" },
    services: { ru: "Услуги", en: "Services" },
    prices: { ru: "Услуги и цены", en: "Services and pricing" },
    contact: { ru: "Контакты", en: "Contact" },
    skip:    { ru: "К содержимому", en: "Skip to content" },
    scroll:  { ru: "Листайте вниз", en: "Scroll down" },
    catalog: { ru: "Все проекты", en: "All projects" },
    more:    { ru: "Подробнее", en: "Details" },
    visit:   { ru: "Открыть проект", en: "Open project" },
    close:   { ru: "Закрыть", en: "Close" },
    open:    { ru: "смотреть", en: "view" },
    role:    { ru: "Роль", en: "Role" },
    year:    { ru: "Год", en: "Year" },
    tech:    { ru: "Технологии", en: "Built with" },
    top:     { ru: "Вернуться наверх", en: "Back to Top" }
  },

  catalog: {
    ru: { home: 'На главную', back: 'К избранным проектам', all: 'Все', filter: 'Категории', count: 'Показано проектов', demo: 'Демо', code: 'Код', svg: 'Исходник SVG', preview: 'Превью' },
    en: { home: 'Home', back: 'Featured projects', all: 'All', filter: 'Categories', count: 'Projects shown', demo: 'Demo', code: 'Code', svg: 'SVG source', preview: 'Preview' }
  },

  services: {
    directionsTitle: { ru: "Направления услуг", en: "Services" },
    items: [
      {
        icon: "page",
        title: { ru: "Веб-разработка", en: "Web development" },
        text: { ru: "Создание сайтов для бизнеса, каталогов, лендингов и портфолио.", en: "Websites for businesses, product catalogs, landing pages and portfolios." }
      },
      {
        icon: "bot",
        title: { ru: "Telegram-боты", en: "Telegram bots" },
        text: { ru: "Боты для приёма заявок, записи клиентов, уведомлений и других задач.", en: "Bots for customer inquiries, bookings, notifications and other tasks." }
      },
      {
        icon: "motion",
        title: { ru: "Автоматизация", en: "Automation" },
        text: { ru: "Программы и инструменты, которые упрощают повседневные задачи и экономят время.", en: "Software and tools that simplify everyday tasks and save time." }
      },
      {
        icon: "layers",
        title: { ru: "Доработка сайтов", en: "Website updates" },
        text: { ru: "	Обновление дизайна, исправление ошибок и добавление новых функций.", en: "Design updates, bug fixes and new features." }
      }
    ],
    pricingTitle: { ru: "Стоимость", en: "Pricing" },
    pricingNote: { ru: "Окончательную стоимость согласуем после обсуждения задачи.", en: "We’ll agree on the final price after discussing your project." },
    currencyLabel: { ru: "Валюта цен", en: "Pricing currency" },
    pricePrefix: { ru: "от", en: "From" },
    paymentNote: {
      ru: "При международных платежах итоговая сумма может отличаться в зависимости от курса валют и комиссии платёжной системы.",
      en: "For international payments, the final amount may vary depending on exchange rates and payment processing fees."
    },
    prices: [
      { title: { ru: "Одностраничный сайт", en: "Single-page Website" }, price: { KZT: 25000, RUB: 4500, USD: 55 } },
      { title: { ru: "Многостраничный сайт", en: "Multi-page website" }, price: { KZT: 50000, RUB: 9000, USD: 110 } },
      { title: { ru: "Telegram-бот", en: "Telegram bot" }, price: { KZT: 15000, RUB: 2700, USD: 33 } },
      { title: { ru: "Автоматизация", en: "Automation" }, quote: { ru: "По договорённости", en: "Custom pricing" } },
      { title: { ru: "Доработка сайта", en: "Website update" }, price: { KZT: 10000, RUB: 1800, USD: 22 } }
    ],
    processTitle: { ru: "Как проходит работа", en: "How It Works" },
    steps: [
      {
        title: { ru: "Обсуждение", en: "Discussion" },
        text: {
          ru: "Определяем задачу, функциональность, стоимость и сроки. Условия оплаты согласуем заранее. Для крупных проектов можем разбить оплату на этапы.",
          en: "We discuss the requirements, features, budget and timeline. We agree on payment terms in advance. For larger projects, we can split payment into stages."
        }
      },
      {
        title: { ru: "Разработка", en: "Development" },
        text: { ru: "Создаю проект и показываю промежуточный результат.", en: "I build the project and share progress along the way." }
      },
      {
        title: { ru: "Проверка", en: "Review" },
        text: {
          ru: "Готовый проект можно показать на тестовом адресе, чтобы вы проверили его до окончательной оплаты. Перед передачей вносим согласованные правки. Небольшой проект по договорённости можно оплатить после проверки результата.",
          en: "I can share a preview link so you can review the finished project before final payment. I make the agreed revisions before delivery. For smaller projects, we can agree on payment after you review the result."
        }
      },
      {
        title: { ru: "Передача", en: "Delivery" },
        text: { ru: "Передаю готовый проект и при необходимости помогаю с запуском.", en: "I deliver the finished project and help with the launch if needed." }
      }
    ],
    faqTitle: { ru: "Частые вопросы", en: "Frequently Asked Questions" },
    faq: [
      {
        question: { ru: "Сколько стоит разработка?", en: "How much does development cost?" },
        answer: {
          ru: "Стоимость зависит от сложности проекта, количества страниц и необходимых функций. Точную цену согласуем до начала работы.",
          en: "The price depends on the project's complexity, number of pages and required features. We'll agree on the final price before starting."
        }
      },
      {
        question: { ru: "Сколько времени занимает разработка?", en: "How long does development take?" },
        answer: {
          ru: "Сроки зависят от объёма и сложности задачи. Обсудим их перед началом работы.",
          en: "The timeline depends on the scope and complexity of the project. We'll discuss it before starting."
        }
      },
      {
        question: { ru: "Как посмотреть проект до окончательной оплаты?", en: "How can I review the project before final payment?" },
        answer: {
          ru: "Если для проекта подходит тестовый адрес, пришлю ссылку, по которой можно проверить, как всё работает. Согласованные правки внесу перед передачей проекта.",
          en: "If a preview link makes sense for the project, I’ll share one so you can try it out. I’ll make the agreed revisions before delivery."
        }
      },
      {
        question: { ru: "Что нужно для начала работы?", en: "What do I need to get started?" },
        answer: {
          ru: "Достаточно описать вашу идею или задачу. Если есть примеры, фотографии, тексты или пожелания к дизайну, можете приложить их.",
          en: "Simply describe your idea or requirements. You can also share references, images, text or design preferences if available."
        }
      },
      {
        question: { ru: "Можно ли заказать сайт без готового дизайна?", en: "Can I order a website without an existing design?" },
        answer: {
          ru: "Да. Внешний вид сайта можно разработать с учётом ваших пожеланий и примеров.",
          en: "Yes. The website design can be developed based on your preferences and references."
        }
      },
      {
        question: { ru: "Будет ли сайт работать на телефонах?", en: "Will my website work on mobile devices?" },
        answer: {
          ru: "Да. Сайты адаптируются под смартфоны, планшеты и компьютеры.",
          en: "Yes. Websites are designed to work on smartphones, tablets and desktops."
        }
      },
      {
        question: { ru: "Нужно ли отдельно оплачивать домен и хостинг?", en: "Do I need to pay separately for a domain and hosting?" },
        answer: {
          ru: "Зависит от проекта. При необходимости помогу подобрать подходящий вариант, включая бесплатный хостинг.",
          en: "It depends on the project. I can help you choose a suitable option, including free hosting where appropriate."
        }
      },
      {
        question: { ru: "Смогу ли я самостоятельно редактировать сайт?", en: "Will I be able to edit the website myself?" },
        answer: {
          ru: "Да, если при разработке предусмотрим панель управления. Возможности редактирования обсудим заранее.",
          en: "Yes, if an administration panel is included. We'll discuss editing capabilities in advance."
        }
      },
      {
        question: { ru: "Можно ли вносить изменения в процессе разработки?", en: "Can I request changes during development?" },
        answer: {
          ru: "Да. Правки в рамках согласованной задачи включены в стоимость. Дополнительные функции обсуждаются отдельно.",
          en: "Yes. Revisions within the agreed scope are included. Additional features are discussed separately."
        }
      },
      {
        question: { ru: "Как происходит оплата?", en: "How does payment work?" },
        answer: {
          ru: "Способ, валюту и условия оплаты согласуем до начала работы. Для небольших проектов можем договориться об оплате после проверки готового результата. Для более крупных проектов возможна поэтапная оплата.",
          en: "We agree on the payment method, currency and terms before work begins. For smaller projects, we can agree on payment after you review the finished work. For larger projects, payment can be split into stages."
        }
      },
      {
        question: { ru: "Возможна ли поддержка после завершения проекта?", en: "Do you offer support after project completion?" },
        answer: {
          ru: "Да. Условия дальнейшего обслуживания, обновлений и доработок обсуждаются отдельно.",
          en: "Yes. Ongoing maintenance, updates and improvements can be discussed separately."
        }
      }
    ],
    telegram: {
      label: { ru: "Написать в Telegram", en: "Message me on Telegram" },
      url: "https://t.me/hardlockup"
    }
  },

  hero: {
    role:  { ru: "Разработчик", en: "Developer" },
    focus: { ru: "ПО · Веб-разработка · Автоматизация", en: "Software · Web · Automation" },
    terms: { ru: "Возможна работа без предоплаты", en: "No upfront payment required for some projects" }
  },

  workTerms: {
    title: { ru: "Сначала результат.", en: "Results first." },
    text: {
      ru: "Для небольших проектов возможна оплата после проверки готового результата. Условия более крупных проектов обсуждаются заранее.",
      en: "For smaller projects, payment after reviewing the completed work is possible. Payment terms for larger projects are agreed in advance."
    },
    pricing: { ru: "Предварительное обсуждение стоимости.", en: "Upfront discussion of pricing." },
    preview: { ru: "Демонстрация проекта до окончательной оплаты.", en: "Project demonstration before final payment." },
    revisions: { ru: "Согласованные правки перед передачей.", en: "Agreed revisions before delivery." },
    more: { ru: "Подробнее об условиях работы", en: "Learn more about the process" }
  },

  about: {
    // {moon} {wave} {dot} вставки
    text: {
      ru: "Создаю сайты, приложения и инструменты для автоматизации. {dot} Интересуюсь архитектурой программного обеспечения, {moon} дизайном интерфейсов и оптимизацией. {wave}",
      en: "I build websites, applications, and automation tools. {dot} I'm interested in software architecture, {moon} interface design, and optimization. {wave}"
    }
  },

  ribbon: {
    first: {
      ru: "Идея ✦ Проектирование ✦ Разработка ✦",
      en: "Idea ✦ Design ✦ Development ✦"
    },
    second: {
      ru: "Тестирование ✦ Оптимизация ✦ Результат ✦",
      en: "Testing ✦ Optimization ✦ Result ✦"
    }
  },


  categories: {
    sites: { ru: "Сайты", en: "Websites" },
    software: { ru: "Программы", en: "Software" },
    bots: { ru: "Боты", en: "Bots" },
    automation: { ru: "Автоматизация", en: "Automation" }
  },

  // Featured projects appear on the homepage in this order. All entries appear in the catalog.
  projects: [
    {
      title: { ru: "ALTURA", en: "ALTURA" }, year: "2026", featured: true, categories: ["sites"],
      image: "assets/projects/altura.webp",
      url: "https://soulyix.github.io/altura-ceilings/",
      source: "https://github.com/soulyix/altura-ceilings",
      bg: "#291f19", ink: "#fff5e9", accent: "#efbf8b",
      summary: {
        ru: "Демо-сайт студии натяжных потолков с визуализатором освещения и расчётом цены для нескольких комнат.",
        en: "A demo site for a stretch ceiling studio. Compare lighting by day and night and estimate costs for several rooms."
      },
      role: { ru: "Фронтенд", en: "Front end" }, tech: ["HTML", "CSS", "JavaScript"]
    },
    {
      title: { ru: "ORAVIA", en: "ORAVIA" }, year: "2026", featured: true, categories: ["sites"],
      image: "assets/projects/oravia.webp",
      url: "https://soulyix.github.io/oravia-dental/",
      source: "https://github.com/soulyix/oravia-dental",
      bg: "#e8f5fb", ink: "#103451", accent: "#64b9e6",
      summary: {
        ru: "Демо-сайт стоматологии с каталогом процедур, расчётом стоимости лечения и формой записи на приём.",
        en: "A dental clinic demo where patients can select procedures, estimate treatment costs and fill out an appointment form."
      },
      role: { ru: "Фронтенд", en: "Front end" }, tech: ["HTML", "CSS", "JavaScript"]
    },
    {
      title: { ru: "VANTA Detailing", en: "VANTA Detailing" }, shortTitle: "VANTA", year: "2026", featured: true, categories: ["sites"],
      image: "assets/projects/vanta.webp", ratio: "16 / 10",
      url: "https://soulyix.github.io/vanta-detailing/",
      source: "https://github.com/soulyix/vanta-detailing",
      bg: "#100f10", ink: "#fff8f3", accent: "#ff7947",
      summary: {
        ru: "Демо-сайт детейлинг-центра с выбором пакета защитной оклейки кузова и расчётом стоимости услуг.",
        en: "A detailing studio demo with a paint protection film configurator and a service cost calculator."
      },
      role: { ru: "Фронтенд", en: "Front end" }, tech: ["HTML", "CSS", "JavaScript"]
    },
    {
      title: { ru: "WebGrade", en: "WebGrade" }, year: "2026", featured: true, categories: ["software"],
      image: "assets/projects/webgrade.webp", url: "",
      source: "https://github.com/soulyix/webgrade",
      bg: "#091825", ink: "#e6fbfa", accent: "#72e6bd",
      summary: {
        ru: "CLI для аудита сайтов без браузера. Выполняет 41 проверку и выдаёт отчёт в формате HTML, JSON или TXT.",
        en: "A command-line website auditor that runs 41 checks without a browser and exports HTML, JSON or plain text reports."
      },
      details: {
        ru: "WebGrade проверяет SEO, доступность, производительность, заголовки безопасности и качество разметки. В HTML-отчёте можно искать замечания и фильтровать их по категориям.",
        en: "WebGrade checks SEO, accessibility, performance, security headers and best practices. The HTML report lets you search findings and filter them by category."
      },
      role: { ru: "Разработка CLI", en: "CLI development" }, tech: ["Python", "HTTPX", "Beautiful Soup", "Typer", "Rich"]
    },
    {
      title: { ru: "NOIR", en: "NOIR" }, year: "2026", featured: false, categories: ["sites"],
      image: "assets/projects/noir.webp",
      url: "https://soulyix.github.io/noir-concept/",
      source: "https://github.com/soulyix/noir-concept",
      bg: "#10161f", ink: "#f1fcfa", accent: "#a5efcc",
      summary: {
        ru: "Концепт сайта веб-студии с подборкой работ и описанием услуг. Есть светлая и тёмная темы, русский и английский языки.",
        en: "A bilingual web studio concept with selected work, services and a choice of light or dark mode."
      },
      role: { ru: "Фронтенд", en: "Front end" }, tech: ["HTML", "CSS", "JavaScript"]
    }
  ],

  stackTitle: { ru: "Технологии", en: "Tech Stack" },

  // Слои сверху вниз
  stack: [
    { name: { ru: "Интерфейс", en: "Frontend" }, color: "#e9b58f", pattern: "window",
      note: { ru: "Внешний вид и функциональность сайтов.", en: "Website appearance and functionality." },
      items: ["HTML", "CSS", "JavaScript", "TypeScript" , "React"] },
    { name: { ru: "Дизайн и анимации", en: "Design & Motion" }, color: "#b9c8f2", pattern: "curves",
      note: { ru: "Графика, визуальные эффекты и интерактивность.", en: "Graphics, visual effects and interactivity." },
      items: ["SVG", "CSS", "JavaScript", "Figma"] },
    { name: { ru: "Серверная часть", en: "Backend" }, color: "#8fb6dd", pattern: "rows",
      note: { ru: "Обработка данных и логика приложений.", en: "Data processing and application logic." },
      items: ["JavaScript", "TypeScript", "Python", "PostgreSQL"] },
    { name: { ru: "Инструменты", en: "Tools" }, color: "#9fd3d6", pattern: "grid",
      note: { ru: "Разработка, тестирование и публикация проектов.", en: "Development, testing and deployment." },
      items: ["Linux", "Git", "GitHub", "VS Code" , "Playwright"] }
  ],

  contact: {
    title: { ru: "Связаться со мной", en: "Contact me" },
    text:  { ru: "По вопросам разработки и сотрудничества.", en: "For development inquiries and collaboration." },
    prices: { ru: "Услуги и цены ↗", en: "Services & pricing ↗" },
    links: [
      { label: "Telegram", handle: "@hardlockup", url: "https://t.me/hardlockup" },
      { label: "Instagram", handle: "@sss0ulyyixx", url: "https://www.instagram.com/sss0ulyyixx/" },
      { label: "Discord", handle: "gi4j", url: "https://discord.com/users/409126522767540234" },
      { label: "GitHub", handle: "soulyix", url: "https://github.com/soulyix" }
    ]
  }
};

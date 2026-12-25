const labels = {
  ru: ['Основная навигация', 'Сегодня', 'Таро', 'Астро', 'Мой мир', 'Ещё', 'Загрузка…'],
  en: ['Main navigation', 'Today', 'Tarot', 'Astro', 'My world', 'More', 'Loading…'],
  es: ['Navegación principal', 'Hoy', 'Tarot', 'Astro', 'Mi mundo', 'Más', 'Cargando…'],
  'pt-BR': ['Navegação principal', 'Hoje', 'Tarô', 'Astro', 'Meu mundo', 'Mais', 'Carregando…'],
  de: ['Hauptnavigation', 'Heute', 'Tarot', 'Astro', 'Meine Welt', 'Mehr', 'Laden…'],
  fr: ['Navigation principale', 'Aujourd’hui', 'Tarot', 'Astro', 'Mon monde', 'Plus', 'Chargement…'],
  it: ['Navigazione principale', 'Oggi', 'Tarocchi', 'Astro', 'Il mio mondo', 'Altro', 'Caricamento…'],
  ja: ['メインナビゲーション', '今日', 'タロット', '星占い', 'マイページ', 'その他', '読み込み中…'],
  ko: ['기본 탐색', '오늘', '타로', '점성술', '나의 세계', '더보기', '로딩 중…'],
  tr: ['Ana menü', 'Bugün', 'Tarot', 'Astro', 'Dünyam', 'Diğer', 'Yükleniyor…'],
  ar: ['التنقل الرئيسي', 'اليوم', 'تاروت', 'الفلك', 'عالمي', 'المزيد', 'جارٍ التحميل…'],
  id: ['Navigasi utama', 'Hari ini', 'Tarot', 'Astro', 'Duniaku', 'Lainnya', 'Memuat…'],
};

export function navigation(locale) {
  const [label, home, tarot, astro, world, more, loading] = labels[locale] || labels.en;
  return { label, home, tarot, astro, world, more, loading };
}

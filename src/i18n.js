export const SUPPORTED_LOCALES = [
  { code: 'ru', label: 'Русский', nativeLabel: 'Русский' },
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'es', label: 'Español', nativeLabel: 'Español' },
  { code: 'pt-BR', label: 'Português (Brasil)', nativeLabel: 'Português (Brasil)' },
  { code: 'de', label: 'Deutsch', nativeLabel: 'Deutsch' },
  { code: 'fr', label: 'Français', nativeLabel: 'Français' },
  { code: 'it', label: 'Italiano', nativeLabel: 'Italiano' },
  { code: 'ja', label: '日本語', nativeLabel: '日本語' },
  { code: 'ko', label: '한국어', nativeLabel: '한국어' },
  { code: 'tr', label: 'Türkçe', nativeLabel: 'Türkçe' },
  { code: 'ar', label: 'العربية', nativeLabel: 'العربية' },
  { code: 'id', label: 'Bahasa Indonesia', nativeLabel: 'Bahasa Indonesia' },
];

const messages = {
  ru: {
    language: 'Язык приложения', back: 'Назад', settingsEyebrow: 'LUNORA · ЛИЧНЫЕ НАСТРОЙКИ', profileTitle: 'Мой профиль',
    intro: 'Управляй личными данными и ежедневными напоминаниями в одном месте.', personal: 'Личные данные',
    nameLabel: 'Как к тебе обращаться', namePlaceholder: 'Твоё имя', birthLabel: 'Дата рождения', birthPlaceholder: 'ДД.ММ.ГГГГ',
    zodiac: 'ТВОЙ СОЛНЕЧНЫЙ ЗНАК', save: 'Сохранить профиль', saving: 'Сохраняем…', saved: 'Изменения сохранены.',
    reminderTitle: 'Ежедневное напоминание', reminderDescription: 'Получай одно сообщение от LUNORA в выбранное время. Часовой пояс определяется настройками устройства.',
    time: 'Время', reminderOn: 'Напоминание включено', reminderOff: 'Напоминание выключено', reminderSaving: 'Сохраняем настройки…',
    reminderCanOff: 'Можно отключить в любой момент', reminderEnable: 'Включи, чтобы получать сообщение каждый день',
    timezone: 'Часовой пояс устройства', balanceTitle: 'Мои возможности', credits: 'Баланс раскладов',
    active: 'Активна', inactive: 'Не подключена', autoRenewInfo: 'Подписка продлевается автоматически. Если отключить продление, доступ останется до конца уже оплаченного периода — новых списаний не будет.',
    cancelRenew: 'Отключить автопродление', cancelQuestion: 'Точно отключить автопродление?', keep: 'Оставить', confirmCancel: 'Да, отключить',
    cancelling: 'Отключаем…', cancelled: 'Автопродление отключено', subscriptionUntil: 'Подписка продолжает действовать до конца оплаченного периода. Новых списаний не будет.',
    privacyTitle: 'Твои данные и приватность', privacy1: 'Имя и дата рождения используются для персонализации и хранятся в профиле LUNORA.',
    privacy2: 'История раскладов и избранное привязаны к твоему Telegram-аккаунту.', privacy3: 'Профили MY PEOPLE синхронизируются с аккаунтом; записи настроения остаются на устройстве.',
    disclaimer: 'Таро и астрология в LUNORA — символические инструменты для размышления, а не гарантированные предсказания или замена профессиональной консультации.',
    authConnected: 'Подключён Telegram-аккаунт', authWaiting: 'Ожидает подключения Telegram', profileFallback: 'Твой профиль',
    nameError: 'Имя должно содержать от 1 до 40 символов.', birthError: 'Проверь дату рождения в формате ДД.ММ.ГГГГ.',
    saveError: 'Не удалось сохранить профиль. Попробуй ещё раз.', authHint: 'Открой Mini App через Telegram, чтобы изменить профиль.',
    cancelError: 'Не удалось отключить автопродление.', reminderAria: 'Включить или выключить ежедневное напоминание',
  },
  en: {
    language: 'App language', back: 'Back', settingsEyebrow: 'LUNORA · PERSONAL SETTINGS', profileTitle: 'My profile',
    intro: 'Manage your personal details and daily reminders in one place.', personal: 'Personal details',
    nameLabel: 'What should we call you?', namePlaceholder: 'Your name', birthLabel: 'Date of birth', birthPlaceholder: 'DD.MM.YYYY',
    zodiac: 'YOUR SUN SIGN', save: 'Save profile', saving: 'Saving…', saved: 'Changes saved.',
    reminderTitle: 'Daily reminder', reminderDescription: 'Get one message from LUNORA at your chosen time. Your device settings determine the time zone.',
    time: 'Time', reminderOn: 'Reminder is on', reminderOff: 'Reminder is off', reminderSaving: 'Saving settings…',
    reminderCanOff: 'You can turn it off at any time', reminderEnable: 'Turn it on to receive a message every day',
    timezone: 'Device time zone', balanceTitle: 'My benefits', credits: 'Reading credits',
    active: 'Active', inactive: 'Not subscribed', autoRenewInfo: 'Your subscription renews automatically. If you turn off renewal, access remains until the end of the paid period and no further charges will be made.',
    cancelRenew: 'Turn off auto-renewal', cancelQuestion: 'Turn off auto-renewal?', keep: 'Keep it', confirmCancel: 'Yes, turn it off',
    cancelling: 'Turning off…', cancelled: 'Auto-renewal is off', subscriptionUntil: 'Your subscription remains active until the paid period ends. No further charges will be made.',
    privacyTitle: 'Your data and privacy', privacy1: 'Your name and date of birth personalize LUNORA and are stored in your profile.',
    privacy2: 'Your reading history and favorites are linked to your Telegram account.', privacy3: 'MY PEOPLE profiles sync with your account; mood entries stay on your device.',
    disclaimer: 'Tarot and astrology in LUNORA are symbolic tools for reflection, not guaranteed predictions or a substitute for professional advice.',
    authConnected: 'Telegram account connected', authWaiting: 'Waiting for Telegram connection', profileFallback: 'Your profile',
    nameError: 'Enter a name between 1 and 40 characters.', birthError: 'Check your date of birth (DD.MM.YYYY).',
    saveError: 'Could not save your profile. Please try again.', authHint: 'Open the Mini App in Telegram to edit your profile.',
    cancelError: 'Could not turn off auto-renewal.', reminderAria: 'Turn daily reminders on or off',
  },
  es: {
    language: 'Idioma de la aplicación', back: 'Volver', settingsEyebrow: 'LUNORA · AJUSTES PERSONALES', profileTitle: 'Mi perfil',
    intro: 'Gestiona tus datos personales y recordatorios diarios en un solo lugar.', personal: 'Datos personales',
    nameLabel: '¿Cómo te llamamos?', namePlaceholder: 'Tu nombre', birthLabel: 'Fecha de nacimiento', birthPlaceholder: 'DD.MM.AAAA',
    zodiac: 'TU SIGNO SOLAR', save: 'Guardar perfil', saving: 'Guardando…', saved: 'Cambios guardados.',
    reminderTitle: 'Recordatorio diario', reminderDescription: 'Recibe un mensaje de LUNORA a la hora que elijas. La zona horaria se obtiene de tu dispositivo.',
    time: 'Hora', reminderOn: 'Recordatorio activado', reminderOff: 'Recordatorio desactivado', reminderSaving: 'Guardando ajustes…',
    reminderCanOff: 'Puedes desactivarlo cuando quieras', reminderEnable: 'Actívalo para recibir un mensaje cada día',
    timezone: 'Zona horaria del dispositivo', balanceTitle: 'Mis ventajas', credits: 'Créditos de tiradas',
    active: 'Activa', inactive: 'No suscrita', autoRenewInfo: 'La suscripción se renueva automáticamente. Si desactivas la renovación, conservarás el acceso hasta el final del periodo pagado y no habrá más cargos.',
    cancelRenew: 'Desactivar renovación automática', cancelQuestion: '¿Desactivar la renovación automática?', keep: 'Mantener', confirmCancel: 'Sí, desactivar',
    cancelling: 'Desactivando…', cancelled: 'Renovación automática desactivada', subscriptionUntil: 'Tu suscripción seguirá activa hasta el final del periodo pagado. No habrá más cargos.',
    privacyTitle: 'Tus datos y privacidad', privacy1: 'Tu nombre y fecha de nacimiento se utilizan para personalizar LUNORA y se guardan en tu perfil.',
    privacy2: 'Tu historial de tiradas y favoritos están vinculados a tu cuenta de Telegram.', privacy3: 'Los perfiles MY PEOPLE se sincronizan con tu cuenta; los registros de ánimo permanecen en tu dispositivo.',
    disclaimer: 'El Tarot y la astrología en LUNORA son herramientas simbólicas de reflexión, no predicciones garantizadas ni sustitutos del asesoramiento profesional.',
    authConnected: 'Cuenta de Telegram conectada', authWaiting: 'Esperando conexión con Telegram', profileFallback: 'Tu perfil',
    nameError: 'Introduce un nombre de entre 1 y 40 caracteres.', birthError: 'Comprueba la fecha de nacimiento (DD.MM.AAAA).',
    saveError: 'No se pudo guardar el perfil. Inténtalo de nuevo.', authHint: 'Abre la Mini App en Telegram para editar tu perfil.',
    cancelError: 'No se pudo desactivar la renovación automática.', reminderAria: 'Activar o desactivar el recordatorio diario',
  },
  'pt-BR': {
    language: 'Idioma do aplicativo', back: 'Voltar', settingsEyebrow: 'LUNORA · CONFIGURAÇÕES PESSOAIS', profileTitle: 'Meu perfil',
    intro: 'Gerencie seus dados pessoais e lembretes diários em um só lugar.', personal: 'Dados pessoais',
    nameLabel: 'Como devemos chamar você?', namePlaceholder: 'Seu nome', birthLabel: 'Data de nascimento', birthPlaceholder: 'DD.MM.AAAA',
    zodiac: 'SEU SIGNO SOLAR', save: 'Salvar perfil', saving: 'Salvando…', saved: 'Alterações salvas.',
    reminderTitle: 'Lembrete diário', reminderDescription: 'Receba uma mensagem da LUNORA no horário escolhido. O fuso horário é definido pelas configurações do dispositivo.',
    time: 'Horário', reminderOn: 'Lembrete ativado', reminderOff: 'Lembrete desativado', reminderSaving: 'Salvando configurações…',
    reminderCanOff: 'Você pode desativar quando quiser', reminderEnable: 'Ative para receber uma mensagem todos os dias',
    timezone: 'Fuso horário do dispositivo', balanceTitle: 'Meus benefícios', credits: 'Créditos de tiragem',
    active: 'Ativa', inactive: 'Não assinada', autoRenewInfo: 'A assinatura é renovada automaticamente. Ao desativar a renovação, o acesso continua até o fim do período pago e não haverá novas cobranças.',
    cancelRenew: 'Desativar renovação automática', cancelQuestion: 'Desativar a renovação automática?', keep: 'Manter', confirmCancel: 'Sim, desativar',
    cancelling: 'Desativando…', cancelled: 'Renovação automática desativada', subscriptionUntil: 'Sua assinatura permanece ativa até o fim do período pago. Não haverá novas cobranças.',
    privacyTitle: 'Seus dados e privacidade', privacy1: 'Seu nome e data de nascimento personalizam a LUNORA e ficam armazenados no seu perfil.',
    privacy2: 'Seu histórico de tiragens e favoritos está vinculado à sua conta do Telegram.', privacy3: 'Os perfis MY PEOPLE são sincronizados com sua conta; os registros de humor ficam no dispositivo.',
    disclaimer: 'Tarô e astrologia na LUNORA são ferramentas simbólicas de reflexão, não previsões garantidas nem substitutos de orientação profissional.',
    authConnected: 'Conta do Telegram conectada', authWaiting: 'Aguardando conexão com o Telegram', profileFallback: 'Seu perfil',
    nameError: 'Informe um nome com 1 a 40 caracteres.', birthError: 'Verifique a data de nascimento (DD.MM.AAAA).',
    saveError: 'Não foi possível salvar o perfil. Tente novamente.', authHint: 'Abra a Mini App no Telegram para editar seu perfil.',
    cancelError: 'Não foi possível desativar a renovação automática.', reminderAria: 'Ativar ou desativar o lembrete diário',
  },
};

const aliases = { en: 'en', es: 'es', 'pt-BR': 'pt-BR', de: 'en', fr: 'en', it: 'en', ja: 'en', ko: 'en', tr: 'en', ar: 'en', id: 'en' };
export function normalizeLocale(value) {
  const raw = String(value || '').trim().replace('_', '-');
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower === 'pt' || lower === 'pt-br' || lower.startsWith('pt-br-')) return 'pt-BR';
  const base = lower.split('-')[0];
  return SUPPORTED_LOCALES.some((item) => item.code.toLowerCase() === lower) ? SUPPORTED_LOCALES.find((item) => item.code.toLowerCase() === lower).code
    : SUPPORTED_LOCALES.some((item) => item.code.toLowerCase() === base) ? SUPPORTED_LOCALES.find((item) => item.code.toLowerCase() === base).code : null;
}
export function detectLocale({ telegramLanguage, browserLanguages = [] } = {}) {
  return normalizeLocale(telegramLanguage) || browserLanguages.map(normalizeLocale).find(Boolean) || 'en';
}
export function getInitialLocale() {
  try {
    const saved = localStorage.getItem('lunora-locale');
    if (saved && SUPPORTED_LOCALES.some((item) => item.code === saved)) return saved;
  } catch {}
  const telegramLanguage = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code;
  const browserLanguages = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
  return detectLocale({ telegramLanguage, browserLanguages });
}

const appMessages = {
  ru: { tagline:'ТВОЙ ЛИЧНЫЙ КОСМОС', services:'ТАРО · АСТРОЛОГИЯ · СОВМЕСТИМОСТЬ · ГОРОСКОПЫ', listen:'ПРИСЛУШАЙСЯ К СВОЕЙ ВСЕЛЕННОЙ', awakening:'Пробуждаем звёзды…', threads:'Соединяем нити твоей судьбы…', ready:'Твой личный космос готов', worldEyebrow:'LUNORA · ТВОЙ ЛИЧНЫЙ КОСМОС', worldCopy:'Таро, астрология и тайны звёзд собираются в твою вселенную', worldFoot:'СЛЕДУЙ ЗА СВОЕЙ ЗВЕЗДОЙ', onboardingEyebrow:'НАЧАЛО ТВОЕГО ПУТИ', onboardingTitle:'Давай знакомиться, путник звёзд', onboardingCopy:'Сохраним немного информации, чтобы LUNORA могла обращаться к тебе по имени и готовить персональные астрологические подсказки.', nameQuestion:'Как тебя называть?', namePlaceholder:'Твоё имя', birthDate:'Дата рождения', birthPlaceholder:'ДД.ММ.ГГГГ', birthHint:'Введи дату цифрами, например 24.08.1995', zodiac:'ТВОЙ ЗНАК ЗОДИАКА', saving:'СОХРАНЯЕМ…', enter:'ОТКРЫТЬ МОЙ МИР', privacy:'Данные сохраняются в твоём профиле LUNORA и не отображаются другим пользователям.', todayEyebrow:'ТВОЙ ЛИЧНЫЙ КОСМОС', todayTitle:'Сегодня в', day:'ТВОЙ ДЕНЬ', dailyOpen:'Открыть карту дня бесплатно', dailyHistory:'Открыть историю раскладов', moon:'ЛУННЫЙ РИТМ', moonCalendar:'Календарь Луны', astrology:'АСТРОЛОГИЯ', natal:'Моя натальная карта', planets:'Планеты и личные символы', explore:'Исследовать', mood:'МОЁ СОСТОЯНИЕ', moodQuestion:'Как ты себя чувствуешь?', moodSaved:'Состояние отмечено', reminder:'ЕЖЕДНЕВНЫЙ РИТУАЛ', reminderTitle:'Возвращайся в свой космос', reminderBody:'Одно бережное сообщение в Telegram — гороскоп, лунный ритм и карта дня.' },
  en: { tagline:'YOUR PERSONAL UNIVERSE', services:'TAROT · ASTROLOGY · COMPATIBILITY · HOROSCOPES', listen:'LISTEN TO YOUR UNIVERSE', awakening:'Awakening the stars…', threads:'Weaving the threads of your path…', ready:'Your personal universe is ready', worldEyebrow:'LUNORA · YOUR PERSONAL UNIVERSE', worldCopy:'Tarot, astrology and the mysteries of the stars come together in your universe', worldFoot:'FOLLOW YOUR STAR', onboardingEyebrow:'THE BEGINNING OF YOUR JOURNEY', onboardingTitle:'Let’s meet, star wanderer', onboardingCopy:'Share a little information so LUNORA can address you by name and prepare personal astrology insights.', nameQuestion:'What should we call you?', namePlaceholder:'Your name', birthDate:'Date of birth', birthPlaceholder:'DD.MM.YYYY', birthHint:'Enter the date using numbers, for example 24.08.1995', zodiac:'YOUR ZODIAC SIGN', saving:'SAVING…', enter:'ENTER MY WORLD', privacy:'Your details are saved in your LUNORA profile and are not shown to other users.', todayEyebrow:'YOUR PERSONAL UNIVERSE', todayTitle:'Today in', day:'YOUR DAY', dailyOpen:'Open your free card of the day', dailyHistory:'Open reading history', moon:'MOON RHYTHM', moonCalendar:'Moon calendar', astrology:'ASTROLOGY', natal:'My natal chart', planets:'Planets and personal symbols', explore:'Explore', mood:'MY MOOD', moodQuestion:'How are you feeling?', moodSaved:'Mood saved', reminder:'DAILY RITUAL', reminderTitle:'Return to your universe', reminderBody:'One gentle Telegram message — your horoscope, moon rhythm and card of the day.' },
  es: { tagline:'TU UNIVERSO PERSONAL', services:'TAROT · ASTROLOGÍA · COMPATIBILIDAD · HORÓSCOPOS', listen:'ESCUCHA TU UNIVERSO', awakening:'Despertando las estrellas…', threads:'Uniendo los hilos de tu camino…', ready:'Tu universo personal está listo', worldEyebrow:'LUNORA · TU UNIVERSO PERSONAL', worldCopy:'El tarot, la astrología y los misterios de las estrellas se unen en tu universo', worldFoot:'SIGUE TU ESTRELLA', onboardingEyebrow:'EL COMIENZO DE TU CAMINO', onboardingTitle:'Vamos a conocernos, viajero de las estrellas', onboardingCopy:'Comparte algunos datos para que LUNORA pueda llamarte por tu nombre y preparar consejos astrológicos personalizados.', nameQuestion:'¿Cómo te llamamos?', namePlaceholder:'Tu nombre', birthDate:'Fecha de nacimiento', birthPlaceholder:'DD.MM.AAAA', birthHint:'Introduce la fecha con números, por ejemplo 24.08.1995', zodiac:'TU SIGNO DEL ZODÍACO', saving:'GUARDANDO…', enter:'ENTRAR EN MI MUNDO', privacy:'Tus datos se guardan en tu perfil de LUNORA y no se muestran a otros usuarios.', todayEyebrow:'TU UNIVERSO PERSONAL', todayTitle:'Hoy en', day:'TU DÍA', dailyOpen:'Abrir tu carta diaria gratis', dailyHistory:'Abrir historial de tiradas', moon:'RITMO LUNAR', moonCalendar:'Calendario lunar', astrology:'ASTROLOGÍA', natal:'Mi carta natal', planets:'Planetas y símbolos personales', explore:'Explorar', mood:'MI ESTADO DE ÁNIMO', moodQuestion:'¿Cómo te sientes?', moodSaved:'Estado guardado', reminder:'RITUAL DIARIO', reminderTitle:'Vuelve a tu universo', reminderBody:'Un mensaje amable en Telegram: horóscopo, ritmo lunar y carta del día.' },
  'pt-BR': { tagline:'SEU UNIVERSO PESSOAL', services:'TARÔ · ASTROLOGIA · COMPATIBILIDADE · HORÓSCOPOS', listen:'OUÇA SEU UNIVERSO', awakening:'Despertando as estrelas…', threads:'Conectando os fios do seu caminho…', ready:'Seu universo pessoal está pronto', worldEyebrow:'LUNORA · SEU UNIVERSO PESSOAL', worldCopy:'Tarô, astrologia e os mistérios das estrelas se encontram no seu universo', worldFoot:'SIGA SUA ESTRELA', onboardingEyebrow:'O COMEÇO DA SUA JORNADA', onboardingTitle:'Vamos nos conhecer, viajante das estrelas', onboardingCopy:'Compartilhe algumas informações para que a LUNORA possa chamar você pelo nome e preparar orientações astrológicas personalizadas.', nameQuestion:'Como devemos chamar você?', namePlaceholder:'Seu nome', birthDate:'Data de nascimento', birthPlaceholder:'DD/MM/AAAA', birthHint:'Digite a data em números, por exemplo 24/08/1995', zodiac:'SEU SIGNO DO ZODÍACO', saving:'SALVANDO…', enter:'ENTRAR NO MEU MUNDO', privacy:'Seus dados ficam salvos no seu perfil LUNORA e não são exibidos a outros usuários.', todayEyebrow:'SEU UNIVERSO PESSOAL', todayTitle:'Hoje na', day:'SEU DIA', dailyOpen:'Abrir sua carta do dia grátis', dailyHistory:'Abrir histórico de tiragens', moon:'RITMO LUNAR', moonCalendar:'Calendário lunar', astrology:'ASTROLOGIA', natal:'Meu mapa astral', planets:'Planetas e símbolos pessoais', explore:'Explorar', mood:'MEU HUMOR', moodQuestion:'Como você está se sentindo?', moodSaved:'Humor registrado', reminder:'RITUAL DIÁRIO', reminderTitle:'Volte ao seu universo', reminderBody:'Uma mensagem acolhedora no Telegram: horóscopo, ritmo lunar e carta do dia.' }
};

export function translate(locale, key) {
  const effective = aliases[locale] || locale || 'en';
  return messages[effective]?.[key] ?? appMessages[effective]?.[key] ?? messages.en[key] ?? appMessages.en[key] ?? key;
}

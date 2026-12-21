const COPY = {
 ru: { back:'На главную',title:'Путешествие по',cosmos:'космосу',intro:'Исследуй планеты, выбирай их на карте и открывай интересные факты.',note:'Интерактивная иллюстрация. Размеры и расстояния условные.',system:'СОЛНЕЧНАЯ СИСТЕМА',planets:'8 планет',scale:'МАСШТАБ',day:'Сутки',year:'Год',image:'Изображение',next:'Следующий шаг — твоя натальная карта',nextText:'Построим её по дате, времени и месту рождения. Планетные позиции будут рассчитаны отдельно, а не взяты с этой иллюстрации.',create:'Создать карту',compat:'Совместимость двух натальных карт',compatText:'Сравним эмоциональный ритм, притяжение, общение и взаимные аспекты планет.',compare:'Проверить пару',source:'Факты и изображение Юпитера: NASA. Карта не показывает текущие астрономические координаты.',types:['Каменистая планета','Каменистая планета','Каменистая планета','Каменистая планета','Газовый гигант','Газовый гигант','Ледяной гигант','Ледяной гигант'],facts:[],days:['58,6 земных суток','243 земных суток','23 ч 56 мин','24 ч 37 мин','9 ч 56 мин','10 ч 33 мин','17 ч 14 мин','16 ч 6 мин'],years:['88 земных суток','225 земных суток','365,25 суток','687 земных суток','11,86 года','29,4 года','84 года','164,8 года'] },
 en: {
  back:'Home',title:'Explore the',cosmos:'cosmos',intro:'Explore the planets, select them on the map and discover fascinating facts.',note:'Interactive illustration. Sizes and distances are not to scale.',system:'SOLAR SYSTEM',planets:'8 planets',scale:'ZOOM',day:'Day',year:'Year',image:'Image',next:'Next step — your natal chart',nextText:'Build it from your birth date, time and place. Planetary positions are calculated separately, not taken from this illustration.',create:'Create chart',compat:'Compare two natal charts',compatText:'Explore emotional rhythm, attraction, communication and planetary aspects.',compare:'Compare couple',source:'Facts and image of Jupiter: NASA. This map does not show current astronomical coordinates.',
  types:['Rocky planet','Rocky planet','Rocky planet','Rocky planet','Gas giant','Gas giant','Ice giant','Ice giant'],
  days:['58.6 Earth days','243 Earth days','23 h 56 min','24 h 37 min','9 h 56 min','10 h 33 min','17 h 14 min','16 h 6 min'],years:['88 Earth days','225 Earth days','365.25 days','687 Earth days','11.86 years','29.4 years','84 years','164.8 years'],
  facts:[
   'Mercury is the closest planet to the Sun. It has almost no atmosphere to retain heat.',
   'Venus has a dense atmosphere that creates an intense greenhouse effect. It is the hottest planet.',
   'Earth is the only known world with stable liquid surface water and life.',
   'Mars gets its red colour from iron oxides in dust and rocks. It has volcanoes and ancient river valleys.',
   'Jupiter is the largest planet in the Solar System. The Great Red Spot is a giant atmospheric storm.',
   'Saturn is famous for its rings of ice and rock. Its average density is lower than water.',
   'Uranus has an extreme axial tilt: it rotates almost on its side.',
   'Neptune is the farthest planet from the Sun and has extremely fast winds.'
  ]
 },
 es: {
  back:'Inicio',title:'Viaje por el',cosmos:'cosmos',intro:'Explora los planetas, selecciónalos en el mapa y descubre datos interesantes.',note:'Ilustración interactiva. Los tamaños y las distancias no están a escala.',system:'SISTEMA SOLAR',planets:'8 planetas',scale:'ESCALA',day:'Día',year:'Año',image:'Imagen',next:'Siguiente paso: tu carta natal',nextText:'La calcularemos con tu fecha, hora y lugar de nacimiento. Las posiciones planetarias se calcularán por separado.',create:'Crear carta',compat:'Compatibilidad de dos cartas natales',compatText:'Explora el ritmo emocional, la atracción, la comunicación y los aspectos planetarios.',compare:'Comparar pareja',source:'Datos e imagen de Júpiter: NASA. El mapa no muestra las coordenadas astronómicas actuales.',
  types:['Planeta rocoso','Planeta rocoso','Planeta rocoso','Planeta rocoso','Gigante gaseoso','Gigante gaseoso','Gigante helado','Gigante helado'],
  days:['58,6 días terrestres','243 días terrestres','23 h 56 min','24 h 37 min','9 h 56 min','10 h 33 min','17 h 14 min','16 h 6 min'],years:['88 días terrestres','225 días terrestres','365,25 días','687 días terrestres','11,86 años','29,4 años','84 años','164,8 años'],
  facts:['Mercurio es el planeta más cercano al Sol. Casi no tiene atmósfera para retener el calor.','La densa atmósfera de Venus provoca un intenso efecto invernadero. Es el planeta más caliente.','La Tierra es el único mundo conocido con agua líquida estable en la superficie y vida.','El color rojo de Marte se debe a los óxidos de hierro. Tiene volcanes y antiguos valles fluviales.','Júpiter es el planeta más grande del sistema solar. La Gran Mancha Roja es una enorme tormenta.','Saturno es famoso por sus anillos de hielo y roca. Su densidad media es menor que la del agua.','Urano tiene una inclinación axial extrema: gira prácticamente de lado.','Neptuno es el planeta más lejano del Sol y presenta vientos extremadamente rápidos.']
 },
 'pt-BR': {
  back:'Início',title:'Jornada pelo',cosmos:'cosmos',intro:'Explore os planetas, selecione-os no mapa e descubra fatos interessantes.',note:'Ilustração interativa. Tamanhos e distâncias não estão em escala.',system:'SISTEMA SOLAR',planets:'8 planetas',scale:'ESCALA',day:'Dia',year:'Ano',image:'Imagem',next:'Próximo passo — seu mapa natal',nextText:'Vamos criá-lo com sua data, hora e local de nascimento. As posições planetárias serão calculadas separadamente.',create:'Criar mapa',compat:'Compatibilidade de dois mapas natais',compatText:'Explore o ritmo emocional, a atração, a comunicação e os aspectos planetários.',compare:'Comparar casal',source:'Fatos e imagem de Júpiter: NASA. O mapa não mostra as coordenadas astronômicas atuais.',
  types:['Planeta rochoso','Planeta rochoso','Planeta rochoso','Planeta rochoso','Gigante gasoso','Gigante gasoso','Gigante de gelo','Gigante de gelo'],
  days:['58,6 dias terrestres','243 dias terrestres','23 h 56 min','24 h 37 min','9 h 56 min','10 h 33 min','17 h 14 min','16 h 6 min'],years:['88 dias terrestres','225 dias terrestres','365,25 dias','687 dias terrestres','11,86 anos','29,4 anos','84 anos','164,8 anos'],
  facts:['Mercúrio é o planeta mais próximo do Sol. Quase não possui atmosfera para reter calor.','A atmosfera densa de Vênus cria um forte efeito estufa. É o planeta mais quente.','A Terra é o único mundo conhecido com água líquida estável na superfície e vida.','A cor avermelhada de Marte vem dos óxidos de ferro. O planeta tem vulcões e antigos vales fluviais.','Júpiter é o maior planeta do Sistema Solar. A Grande Mancha Vermelha é uma enorme tempestade.','Saturno é famoso por seus anéis de gelo e rocha. Sua densidade média é menor que a da água.','Urano tem uma inclinação axial extrema: gira praticamente de lado.','Netuno é o planeta mais distante do Sol e apresenta ventos extremamente rápidos.']
 }
};
const PLANETS = {
 ru:['Меркурий','Венера','Земля','Марс','Юпитер','Сатурн','Уран','Нептун'],
 en:['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'],
 es:['Mercurio','Venus','Tierra','Marte','Júpiter','Saturno','Urano','Neptuno'],
 'pt-BR':['Mercúrio','Vênus','Terra','Marte','Júpiter','Saturno','Urano','Netuno']
};
export function getAstroExplorerCopy(locale='en') {
 const lang = COPY[locale] ? locale : 'en';
 return { ...COPY[lang], planetNames: PLANETS[lang] };
}

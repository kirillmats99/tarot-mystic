import * as library from 'circular-natal-horoscope-js/dist/index.js';
import {solarReturn} from './universe.js';
import {getZonedClock} from './astroTime.js';
const {Origin,Horoscope}=library.default?.Origin?library.default:library;

export function solarChart(chart){
      const sun=chart.planets.find(p=>p.key==='sun'||p.name==='Солнце');
      function sky(date){
        const c=getZonedClock(date,chart.timezone);
        const origin=new Origin({...c,month:c.month-1,latitude:chart.latitude,longitude:chart.longitude});
        return new Horoscope({origin,houseSystem:'whole-sign',zodiac:'tropical',aspectTypes:['major'],aspectPoints:['bodies'],aspectWithPoints:['bodies'],language:'en'}).CelestialBodies.all;
      }
      const moment=solarReturn(chart.birthDate,2027,sun.longitude,d=>sky(d).find(p=>p.key==='sun').ChartPosition.Ecliptic.DecimalDegrees);
      const moon=sky(moment).find(p=>p.key==='moon');
      return {moment,moon};
}

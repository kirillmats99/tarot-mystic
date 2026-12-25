export function numbers(date,year=new Date().getFullYear()){
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return null;
  const sum=s=>1+(String(s).replace(/-/g,'').split('').reduce((n,c)=>n+Number(c),0)-1)%9;
  return [sum(date),sum(date.slice(-2)),sum(year+date.slice(4))];
}

export function solarReturn(birth,year,target,longitude){
  if(!Number.isFinite(target))throw Error('Нет положения Солнца');
  const center=Date.parse(year+birth.slice(4)+'T12:00Z');
  let low=center-4*86400000, high=center+4*86400000;
  const offset=time=> (longitude(new Date(time))-target+540)%360-180;
  if(!(offset(low)<0&&offset(high)>0))throw Error('Проверь данные рождения');
  while(high-low>60000){
    const mid=Math.floor((high+low)/2);
    const delta=offset(mid);
    if(!Number.isFinite(delta))throw Error('Ошибка расчёта');
    if(delta<0)low=mid;
    else high=mid;
  }
  return new Date(high);
}

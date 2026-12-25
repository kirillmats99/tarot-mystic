// Raster pages preserve Cyrillic and system fonts offline without uploading readings.
export function makePdf(images){
  const parts=[],offsets=[0];
  let length=0;
  function append(value){
    const bytes=typeof value==='string'?new TextEncoder().encode(value):value;
    parts.push(bytes);
    length+=bytes.length;
  }
  function object(id,value){
    offsets[id]=length;
    append(id+' 0 obj\n'+value+'\n');
  }
  append('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj');
  images.forEach((bytes,i)=>{
    const id=3+i*3;
    object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Photo '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>\nendobj');
    object(id+1,'<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream');
    append(bytes);
    append('\nendstream\nendobj\n');
    const command='q 595 0 0 842 0 0 cm /Photo Do Q';
    object(id+2,'<< /Length '+command.length+' >>\nstream\n'+command+'\nendstream\nendobj');
  });
  const start=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const off of offsets.slice(1))append(String(off).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
  return new Blob(parts,{type:'application/pdf'});
}

export function exportPdf(reading,meaning,position,summary){
  const canvas=document.createElement('canvas');
  canvas.width=1190;canvas.height=1684;
  const ctx=canvas.getContext('2d'),images=[];
  let y;
  function finish(){
    const data=canvas.toDataURL('image/jpeg',.91).split(',')[1];
    images.push(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
  }
  function page(){
    ctx.fillStyle='#fffcf6';ctx.fillRect(0,0,1190,1684);
    ctx.fillStyle='#735328';ctx.font='bold 27px serif';
    ctx.fillText('L U N O R A     /     '+(images.length+1),85,95);
    y=160;
  }
  function paragraph(text,heading=false){
    const font=heading?'bold 36px serif':'27px sans-serif';
    function line(s){
      if(y>1580){finish();page()}
      ctx.font=font;ctx.fillStyle=heading?'#522b63':'#272338';
      ctx.fillText(s,85,y,1020);y+=heading?54:39;
    }
    ctx.font=font;
    let row='';
    for(const word of text.split(/\s+/)){
      if(row&&ctx.measureText(row+' '+word).width>1010){line(row);row=''}
      row+=(row?' ':'')+word;
    }
    line(row);y+=16;
  }
  page();paragraph(reading.title,true);paragraph(reading.date);
  reading.cards.forEach((c,i)=>{
    if(y>1380){finish();page()}
    paragraph((c.positionLabel||String(i+1))+' · '+c.name,true);
    paragraph(meaning(c.name)+' '+position(c,reading.spread,i));
  });
  paragraph('Общий итог',true);paragraph(summary.theme+' '+summary.spreadNote+' '+summary.advice);
  finish();
  const link=document.createElement('a');
  link.href=URL.createObjectURL(makePdf(images));link.download='LUNORA.pdf';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}

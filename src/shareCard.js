const WIDTH = 1080;
const HEIGHT = 1920;
const GOLD = '#d9b36a';

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? line + ' ' + word : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else line = candidate;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    let last = lines[lines.length - 1];
    while (last && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
    lines[lines.length - 1] = last.trimEnd() + '…';
  }
  return lines;
}

function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const lines = wrapText(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight));
  return y + lines.length * lineHeight;
}

function drawStory(data) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Не удалось создать изображение на этом устройстве.');

  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, '#10172f');
  bg.addColorStop(.52, '#21172b');
  bg.addColorStop(1, '#090d1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(830, 360, 20, 830, 360, 680);
  glow.addColorStop(0, 'rgba(126,91,170,.34)');
  glow.addColorStop(1, 'rgba(126,91,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 95; i++) {
    const x = (i * 197 + 71) % WIDTH;
    const y = (i * 313 + 109) % HEIGHT;
    ctx.beginPath();
    ctx.arc(x, y, i % 9 === 0 ? 3 : 1.5, 0, Math.PI * 2);
    ctx.fillStyle = i % 4 === 0 ? 'rgba(232,203,145,.78)' : 'rgba(224,225,255,.48)';
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(217,179,106,.42)';
  ctx.lineWidth = 2;
  roundedRect(ctx, 48, 48, WIDTH - 96, HEIGHT - 96, 34);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(217,179,106,.13)';
  roundedRect(ctx, 68, 68, WIDTH - 136, HEIGHT - 136, 25);
  ctx.stroke();

  ctx.save();
  ctx.translate(WIDTH / 2, 205);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 66, -.95, 1.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 100, 34, -.55, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(217,179,106,.48)';
  ctx.stroke();
  ctx.fillStyle = '#f0d7a3';
  ctx.beginPath();
  ctx.arc(57, -43, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7eedc';
  ctx.font = '600 62px Georgia, serif';
  ctx.fillText('LUNORA', WIDTH / 2, 355);
  ctx.fillStyle = GOLD;
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText('YOUR PERSONAL COSMOS', WIDTH / 2, 401);

  ctx.fillStyle = GOLD;
  ctx.font = '600 24px Arial, sans-serif';
  ctx.fillText(String(data.eyebrow || 'МОЙ ЛИЧНЫЙ КОСМОС').toUpperCase(), WIDTH / 2, 535, 850);
  ctx.fillStyle = '#f5e8c9';
  ctx.font = '58px Georgia, serif';
  const titleEnd = drawWrapped(ctx, data.title || 'Твоё послание', WIDTH / 2, 650, 850, 76, 2);
  ctx.fillStyle = '#c9bed9';
  ctx.font = '27px Arial, sans-serif';
  const subtitleEnd = drawWrapped(ctx, data.subtitle || '', WIDTH / 2, titleEnd + 22, 820, 40, 3);

  const points = (data.points || []).slice(0, 5);
  let y = Math.max(900, subtitleEnd + 72);
  const rowHeight = Math.min(128, Math.max(92, (1450 - y) / Math.max(points.length, 1)));
  points.forEach((point, index) => {
    roundedRect(ctx, 130, y, 820, rowHeight - 14, 18);
    ctx.fillStyle = 'rgba(255,255,255,.055)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,179,106,.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = GOLD;
    ctx.font = '600 19px Arial, sans-serif';
    ctx.fillText(String(point.label || ('ТЕМА ' + (index + 1))).toUpperCase(), 166, y + 34, 740);
    ctx.fillStyle = '#f7f0e5';
    ctx.font = '30px Georgia, serif';
    drawWrapped(ctx, point.value || '', 166, y + 76, 740, 36, 2);
    y += rowHeight;
  });

  y = Math.max(y + 28, 1480);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '600 20px Arial, sans-serif';
  ctx.fillText('МЫСЛЬ ДЛЯ РАЗМЫШЛЕНИЯ', WIDTH / 2, y);
  ctx.fillStyle = '#e7e0ed';
  ctx.font = '27px Arial, sans-serif';
  drawWrapped(ctx, data.message || '', WIDTH / 2, y + 58, 800, 42, 4);

  ctx.strokeStyle = 'rgba(217,179,106,.32)';
  ctx.beginPath();
  ctx.moveTo(190, 1730);
  ctx.lineTo(890, 1730);
  ctx.stroke();
  ctx.fillStyle = '#b9aec7';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText(data.footer || 'Символическая подсказка для самоанализа', WIDTH / 2, 1780, 820);
  ctx.fillStyle = GOLD;
  ctx.font = '600 22px Arial, sans-serif';
  ctx.fillText('BY VIKRILL 2026', WIDTH / 2, 1840);
  ctx.fillStyle = '#9e96ae';
  ctx.font = '17px Arial, sans-serif';
  ctx.fillText('LUNORA · YOUR PERSONAL COSMOS', WIDTH / 2, 1875);
  return canvas;
}

async function makeFile(data) {
  const canvas = drawStory(data);
  const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Не удалось подготовить PNG.')), 'image/png'));
  return new File([blob], 'lunora-' + (data.type === 'compatibility' ? 'compatibility' : 'tarot') + '-story.png', { type: 'image/png' });
}

export async function downloadLunoraStory(data) {
  try {
    const file = await makeFile(data);
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    window.alert(error?.message || 'Не удалось создать сторис-карточку.');
  }
}

export async function shareLunoraStory(data) {
  try {
    const file = await makeFile(data);
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'LUNORA · Сторис-карточка' });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    window.alert('PNG-карточка скачана. На Android найди её в приложении «Мои файлы» → «Загрузки» (Downloads), затем открой изображение и выбери «Добавить в альбом» или отправь его в Instagram/Telegram. Автоматически поместить файл в галерею из Mini App браузер не разрешает.');
  } catch (error) {
    window.alert(error?.message || 'Не удалось создать сторис-карточку.');
  }
}

export function normalizeCustomSpread(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : '';
  if (!title || title.length > 40 || /[<>]/.test(title)) throw new Error('Название должно содержать от 1 до 40 символов.');
  if (!Array.isArray(input?.positions) || input.positions.length < 2 || input.positions.length > 10) throw new Error('В раскладе должно быть от 2 до 10 позиций.');
  const positions = input.positions.map((position) => {
    const label = typeof position?.label === 'string' ? position.label.trim() : '';
    const prompt = typeof position?.prompt === 'string' ? position.prompt.trim() : '';
    if (!label || label.length > 32 || /[<>]/.test(label)) throw new Error('Название каждой позиции должно содержать от 1 до 32 символов.');
    if (prompt.length > 160 || /[<>]/.test(prompt)) throw new Error('Описание позиции не должно превышать 160 символов.');
    return { label, prompt };
  });
  return { title, positions };
}

export function normalizeLearningProgress(input) {
  if (!Array.isArray(input?.learnedCards) || input.learnedCards.length > 78) throw new Error('Некорректный список изученных карт.');
  const learnedCards = [...new Set(input.learnedCards.map((name) => {
    if (typeof name !== 'string' || !name.trim() || name.length > 100) throw new Error('Некорректное название карты.');
    return name.trim();
  }))];
  const quizCorrect = Number(input.quizCorrect);
  const quizAttempts = Number(input.quizAttempts);
  if (!Number.isInteger(quizCorrect) || quizCorrect < 0 || quizCorrect > 100000 ||
      !Number.isInteger(quizAttempts) || quizAttempts < 0 || quizAttempts > 100000 || quizCorrect > quizAttempts) {
    throw new Error('Некорректная статистика тренировки.');
  }
  return { learnedCards, quizCorrect, quizAttempts };
}

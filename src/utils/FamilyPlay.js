export function arithmetic(hard, random = Math.random) {
    const add = random() < 0.5;
    let n1 = hard ? 10 + Math.floor(random() * 81) : 1 + Math.floor(random() * 9);
    let n2 = 1 + Math.floor(random() * 9);
    if (!add && n1 < n2) [n1, n2] = [n2, n1];
    const operatorSymbol = add ? '+' : '-';
    const correctAnswer = add ? n1 + n2 : n1 - n2;
    return { n1, n2, operatorSymbol, correctAnswer };
}

export function holdRate(max, reel, tapGain) {
    const seconds = Math.min(9, 2 + Math.sqrt(max) / 14);
    return Math.max(max / seconds * (1 + reel / 50), tapGain * 2);
}

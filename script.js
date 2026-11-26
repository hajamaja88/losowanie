const participants = ['Mariusz', 'Paweł', 'Michał', 'Kasia', 'Gosia', 'Stasiu', 'Lodzia'];
let pairs = [];
let spinning = false;
let wheelRotation = 0;
let pairIndex = 0;

const colors = ['#1d5948','#b73542','#d9b86c','#2f7560','#8e2936','#e8d5a7','#174334','#c65b4c'];
const canvas = document.querySelector('#wheel');
const ctx = canvas.getContext('2d');
const nameInput = document.querySelector('#participantName');
const list = document.querySelector('#participantList');
const count = document.querySelector('#participantCount');
const drawButton = document.querySelector('#drawButton');
const resetDrawButton = document.querySelector('#resetDrawButton');
const currentTurn = document.querySelector('#currentTurn');
const spinStatus = document.querySelector('#spinStatus');
const resultsSection = document.querySelector('#resultsSection');
const results = document.querySelector('#results');
const message = document.querySelector('#message');
const copyMessage = document.querySelector('#copyMessage');

function updateView() {
    count.textContent = `${participants.length} ${
        participants.length === 1 ? 'osoba' :
        participants.length >= 2 && participants.length <= 4 ? 'osoby' : 'osób'
    }`;

    drawButton.disabled = participants.length < 2 || spinning || (pairIndex < pairs.length && pairs.length > 0);
    list.innerHTML = '';

    participants.forEach((name, index) => {
        const li = document.createElement('li');

        const person = document.createElement('span');
        person.className = 'person';
        person.textContent = name;

        const remove = document.createElement('button');
        remove.className = 'remove';
        remove.type = 'button';
        remove.textContent = '×';
        remove.setAttribute('aria-label', `Usuń ${name}`);
        remove.disabled = spinning;

        remove.addEventListener('click', () => {
            participants.splice(index, 1);
            clearDraw();
            updateView();
        });

        li.append(person, remove);
        list.appendChild(li);
    });

    drawWheel();
}

function clearDraw() {
    pairs = [];
    pairIndex = 0;
    results.innerHTML = '';
    resultsSection.hidden = true;
    currentTurn.textContent = 'Wszyscy gotowi? Zaczynamy!';
    spinStatus.textContent = 'Koło czeka na losowanie.';
    copyMessage.textContent = '';
    message.textContent = '';
    drawButton.textContent = '✨ ZAKRĘĆ KOŁEM';
    drawButton.disabled = participants.length < 2;
    wheelRotation = 0;
    canvas.style.transform = 'rotate(0deg)';
}

function addName(value) {
    const name = value.trim().replace(/\s+/g, ' ');
    if (!name) return;
    if (participants.some(p => p.toLocaleLowerCase('pl') === name.toLocaleLowerCase('pl'))) {
        message.textContent = 'Ta osoba jest już na liście.';
        return;
    }
    participants.push(name);
    nameInput.value = '';
    clearDraw();
    updateView();
    nameInput.focus();
}

function drawWheel() {
    const n = participants.length;
    const cx = 300, cy = 300, radius = 284;
    ctx.clearRect(0, 0, 600, 600);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 8, 0, Math.PI * 2);
    ctx.fillStyle = '#f2d99d';
    ctx.fill();

    if (!n) {
        ctx.fillStyle = '#1d5948';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
    }

    const slice = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
        const start = -Math.PI / 2 + i * slice;
        const end = start + slice;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = '#fff4d8';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.save();
        ctx.rotate(start + slice / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const fontSize = n > 10 ? 17 : n > 7 ? 20 : 24;
        ctx.font = `800 ${fontSize}px DM Sans, Arial`;
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#0005';
        ctx.shadowBlur = 3;
        let label = participants[i];
        if (label.length > 15) label = label.slice(0, 14) + '…';
        ctx.fillText(label, radius - 24, 0);
        ctx.restore();
    }
    ctx.restore();
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function createPairs() {
    let receivers;
    do {
        receivers = shuffle([...participants]);
    } while (receivers.some((person, i) => person === participants[i]));
    return participants.map((giver, i) => ({ giver, receiver: receivers[i] }));
}

function renderPair(pair) {
    const card = document.createElement('div');
    card.className = 'result-card';

    const giver = document.createElement('span');
    giver.className = 'giver';
    giver.textContent = pair.giver;

    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.textContent = '➜';

    const receiver = document.createElement('span');
    receiver.className = 'receiver';
    receiver.textContent = pair.receiver;

    card.append(giver, arrow, receiver);
    results.appendChild(card);
}

function spinTo(name) {
    return new Promise(resolve => {
        const index = participants.indexOf(name);
        const slice = 360 / participants.length;
        const center = -90 + (index + 0.5) * slice;
        const desired = ((360 - (center % 360)) % 360);
        const current = ((wheelRotation % 360) + 360) % 360;
        const delta = (desired - current + 360) % 360;
        const extra = 360 * (5 + Math.floor(Math.random() * 3));
        const start = wheelRotation;
        const target = start + extra + delta;
        const duration = 3300;
        const began = performance.now();

        function frame(now) {
            const t = Math.min(1, (now - began) / duration);
            const eased = 1 - Math.pow(1 - t, 4);
            wheelRotation = start + (target - start) * eased;
            canvas.style.transform = `rotate(${wheelRotation}deg)`;
            if (t < 1) requestAnimationFrame(frame);
            else {
                wheelRotation = target;
                resolve();
            }
        }
        requestAnimationFrame(frame);
    });
}

async function startDraw() {
    if (spinning || participants.length < 2) return;

    spinning = true;
    drawButton.disabled = true;
    resetDrawButton.disabled = true;
    document.querySelectorAll('.remove').forEach(button => button.disabled = true);

    resultsSection.hidden = false;
    results.innerHTML = '';
    copyMessage.textContent = '';
    pairs = createPairs();
    pairIndex = 0;

    for (const pair of pairs) {
        currentTurn.textContent = `Teraz losuje: ${pair.giver}`;
        spinStatus.textContent = 'Koło się kręci...';
        await spinTo(pair.receiver);
        renderPair(pair);
        currentTurn.textContent = `${pair.giver} kupuje prezent dla: ${pair.receiver}!`;
        pairIndex++;
        spinStatus.textContent = `Wylosowano ${pairIndex} z ${pairs.length} osób`;
        await new Promise(resolve => setTimeout(resolve, 950));
    }

    currentTurn.textContent = 'Losowanie zakończone! Wesołych Świąt!';
    spinStatus.textContent = 'Wszyscy mają już wylosowaną osobę.';
    drawButton.textContent = 'LOSOWANIE GOTOWE';
    spinning = false;
    resetDrawButton.disabled = false;
    updateView();
    drawButton.disabled = true;
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.querySelector('#participantForm').addEventListener('submit', event => {
    event.preventDefault();
    if (spinning) return;
    addName(nameInput.value);
});

drawButton.addEventListener('click', startDraw);

resetDrawButton.addEventListener('click', () => {
    if (spinning) return;
    clearDraw();
    updateView();
});

document.querySelector('#copyButton').addEventListener('click', async () => {
    const text = 'Świąteczne losowanie prezentów\n' +
        pairs.map(pair => `${pair.giver} → ${pair.receiver}`).join('\n');
    try {
        await navigator.clipboard.writeText(text);
        copyMessage.textContent = 'Wyniki skopiowane do schowka!';
    } catch {
        copyMessage.textContent = 'Nie udało się skopiować automatycznie.';
    }
});

updateView();

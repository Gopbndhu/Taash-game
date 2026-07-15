// URL se parameters extract karna
const urlParams = new URLSearchParams(window.location.search);
const roomCode = urlParams.get('code');
const myPlayerIndex = parseInt(urlParams.get('pIdx'));
const myUid = urlParams.get('uid');
const myName = urlParams.get('name');

document.getElementById('table-code-txt').innerText = roomCode;

let gameActiveData = null;

// Firebase Database listening
database.ref('rooms/' + roomCode).on('value', (snapshot) => {
    const data = snapshot.val();
    if (!data) return;
    gameActiveData = data;

    // UI Updates
    document.getElementById('t1-pits').innerText = data.team1Pits || 0;
    document.getElementById('t2-pits').innerText = data.team2Pits || 0;
    document.getElementById('kaat-txt').innerText = data.kaatSuit;
    if(data.players && data.players[data.currentTurn]) {
        document.getElementById('turn-txt').innerText = data.players[data.currentTurn].name;
    }

    // Host executes distribution when 4 players are locked in
    if (data.status === 'waiting' && data.players.length === 4 && myPlayerIndex === 0) {
        distributeInitialCards(data);
    }

    if (data.status === 'active') {
        document.getElementById('status-notification').innerText = "Game is Live!";
        renderMyHand(data.players[myPlayerIndex].hand || []);
        renderTableArena(data.currentTrick || []);
    }
});

function distributeInitialCards(roomData) {
    let deck = [...roomData.deck];
    let players = [...roomData.players];

    players.forEach(p => {
        p.hand = [];
        for(let i=0; i<5; i++) p.hand.push(deck.pop());
    });

    database.ref('rooms/' + roomCode).update({
        status: 'active',
        deck: deck,
        players: players,
        phase: 'wait_for_kaat'
    });
}

function dealRemainingCards() {
    let deck = [...gameActiveData.deck];
    let players = [...gameActiveData.players];

    for(let step=0; step<2; step++) {
        players.forEach(p => {
            for(let i=0; i<4; i++) p.hand.push(deck.pop());
        });
    }

    database.ref('rooms/' + roomCode).update({
        deck: deck,
        players: players,
        phase: 'gameplay'
    });
}

function renderMyHand(hand) {
    const container = document.getElementById('player-hand-cards');
    container.innerHTML = "";
    hand.forEach((card, idx) => {
        const isRed = (card.suit === 'Hearts' || card.suit === 'Diamonds') ? 'red' : 'black';
        const suitIcon = card.suit === 'Hearts' ? '♥' : card.suit === 'Diamonds' ? '♦' : card.suit === 'Spades' ? '♠' : '♣';
        
        const cardEl = document.createElement('div');
        cardEl.className = `card ${isRed}`;
        cardEl.innerHTML = `<span class="rank">${card.rank}</span><span class="suit">${suitIcon}</span>`;
        cardEl.onclick = () => playThisCard(idx);
        container.appendChild(cardEl);
    });
}

function renderTableArena(trick) {
    const arena = document.getElementById('table-arena');
    arena.innerHTML = "";
    trick.forEach(t => {
        const isRed = (t.card.suit === 'Hearts' || t.card.suit === 'Diamonds') ? 'red' : 'black';
        const suitIcon = t.card.suit === 'Hearts' ? '♥' : t.card.suit === 'Diamonds' ? '♦' : t.card.suit === 'Spades' ? '♠' : '♣';
        
        const cardEl = document.createElement('div');
        cardEl.className = `card ${isRed}`;
        cardEl.style.transform = "scale(0.85)";
        cardEl.innerHTML = `<span class="rank">${t.card.rank}</span><span class="suit">${suitIcon}</span>`;
        arena.appendChild(cardEl);
    });
}

function playThisCard(cardIdx) {
    if (gameActiveData.currentTurn !== myPlayerIndex) return alert("Aapki turn nahi hai!");

    let players = [...gameActiveData.players];
    let playedCard = players[myPlayerIndex].hand.splice(cardIdx, 1)[0];
    
    let trick = gameActiveData.currentTrick || [];
    trick.push({ playerIndex: myPlayerIndex, card: playedCard });

    let updates = {};
    updates['players'] = players;
    updates['currentTrick'] = trick;

    // Rule: Dynamic Kaat generation
    if (trick.length > 1 && gameActiveData.kaatSuit === 'None') {
        let firstCardSuit = trick[0].card.suit;
        if (playedCard.suit !== firstCardSuit) {
            updates['kaatSuit'] = playedCard.suit;
            setTimeout(() => { dealRemainingCards(); }, 800);
        }
    }

    if (trick.length === 4) {
        let winnerIdx = trick[0].playerIndex; 
        let winTeam = players[winnerIdx].team;

        if (winTeam === 1) updates['team1Pits'] = (gameActiveData.team1Pits || 0) + 1;
        else updates['team2Pits'] = (gameActiveData.team2Pits || 0) + 1;

        // Counting the '10s'
        trick.forEach(t => {
            if (t.card.rank === '10') {
                if (winTeam === 1) updates['team1Tens'] = (gameActiveData.team1Tens || 0) + 1;
                else updates['team2Tens'] = (gameActiveData.team2Tens || 0) + 1;
            }
        });

        updates['currentTrick'] = [];
        updates['currentTurn'] = winnerIdx;
    } else {
        updates['currentTurn'] = (gameActiveData.currentTurn + 1) % 4;
    }

    database.ref('rooms/' + roomCode).update(updates);
}

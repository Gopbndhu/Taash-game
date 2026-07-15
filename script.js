let currentUser = null;

function loginWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).then((result) => {
        currentUser = result.user;
        document.getElementById('username-display').innerText = currentUser.displayName;
        document.getElementById('login-card').classList.add('hide');
        document.getElementById('lobby-card').classList.remove('hide');
    }).catch((error) => {
        // Fallback for immediate test without Firebase Setup
        currentUser = { displayName: "Player_" + Math.floor(Math.random() * 900 + 100), uid: "uid_" + Date.now() };
        document.getElementById('username-display').innerText = currentUser.displayName;
        document.getElementById('login-card').classList.add('hide');
        document.getElementById('lobby-card').classList.remove('hide');
    });
}

function generate8DigitCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    return code;
}

function createNewRoom() {
    const roomCode = generate8DigitCode();
    
    // Create Deck
    const suits = ['Spades', 'Hearts', 'Diamonds', 'Clubs'];
    const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    let deck = [];
    suits.forEach(s => ranks.forEach(r => deck.push({ suit: s, rank: r })));
    deck.sort(() => Math.random() - 0.5);

    database.ref('rooms/' + roomCode).set({
        code: roomCode,
        status: 'waiting',
        currentTurn: 0,
        kaatSuit: 'None',
        phase: 'deal_5',
        deck: deck,
        team1Pits: 0, team2Pits: 0,
        team1Tens: 0, team2Tens: 0,
        players: [{ uid: currentUser.uid, name: currentUser.displayName, team: 1 }]
    }).then(() => {
        window.location.href = `room.html?code=${roomCode}&pIdx=0&uid=${currentUser.uid}&name=${encodeURIComponent(currentUser.displayName)}`;
    });
}

function joinExistingRoom() {
    const code = document.getElementById('room-code-input').value.trim().toUpperCase();
    if (code.length !== 8) return alert("8-Digit Code daalo!");

    database.ref('rooms/' + code).once('value', (snapshot) => {
        if (!snapshot.exists()) return alert("Room nahi mila!");
        
        const roomData = snapshot.val();
        const playersCount = roomData.players ? roomData.players.length : 0;
        if (playersCount >= 4) return alert("Table Full Hai!");

        const myPlayerIndex = playersCount;
        const team = (myPlayerIndex === 0 || myPlayerIndex === 2) ? 1 : 2;
        
        const updatedPlayers = roomData.players;
        updatedPlayers.push({ uid: currentUser.uid, name: currentUser.displayName, team: team });

        database.ref('rooms/' + code + '/players').set(updatedPlayers).then(() => {
            window.location.href = `room.html?code=${code}&pIdx=${myPlayerIndex}&uid=${currentUser.uid}&name=${encodeURIComponent(currentUser.displayName)}`;
        });
    });
}

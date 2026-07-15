// Firebase Configuration (Mundu-Game Details Loaded)
const firebaseConfig = {
    apiKey: "AIzaSyBBAFLyZ5Pu-ZnWOA8Zf6VGAI_DuDwz6KM",
    authDomain: "mundu-game.firebaseapp.com",
    databaseURL: "https://mundu-game-default-rtdb.firebaseio.com", // Aapki database URL
    projectId: "mundu-game",
    storageBucket: "mundu-game.firebasestorage.app",
    messagingSenderId: "420487544320",
    appId: "1:420487544320:web:b9dfc799e72c8da1df62e5",
    measurementId: "G-TQEES8DEL2"
};

// Initialize Firebase App & Services
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const database = firebase.database();
const auth = firebase.auth();

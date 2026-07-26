const firebaseConfig = {
  apiKey: "AIzaSyBBlHr1tN9w3gu4k_Rl0XaOUjmvLr_rHWw",
  authDomain: "jimis-store.firebaseapp.com",
  projectId: "jimis-store",
  storageBucket: "jimis-store.firebasestorage.app",
  messagingSenderId: "828700761344",
  appId: "1:828700761344:web:27e516612bf44ae9bf67e5",
  measurementId: "G-MMV2Q98RWB"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();

const inscriptionForm = document.getElementById('inscription-form');

if (inscriptionForm) {
    inscriptionForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        // محاولة الدخول أولاً، وفي حال عدم وجود الحساب إنشاء حساب تلقائياً
        auth.signInWithEmailAndPassword(email, password)
            .then((userCredential) => {
                window.location.href = "index.html";
            })
            .catch((error) => {
                if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                    auth.createUserWithEmailAndPassword(email, password)
                        .then((userCredential) => {
                            alert("Compte créé avec succès !");
                            window.location.href = "index.html"; 
                        })
                        .catch((createError) => {
                            alert("Erreur lors de la création du compte : " + createError.message);
                        });
                } else {
                    alert("Erreur : " + error.message);
                }
            });
    });
}
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCk0HGpxNA7zmb1Jv5_1QgjygRy8qG2sBM",
  authDomain: "hogar-impecable.firebaseapp.com",
  projectId: "hogar-impecable",
  storageBucket: "hogar-impecable.firebasestorage.app",
  messagingSenderId: "404401599726",
  appId: "1:404401599726:web:db20fb57c627e522f7afff",
  measurementId: "G-ZYRTY6ERFK"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
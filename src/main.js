import { startApp } from "./ui.js";

const app = document.querySelector("#app");
if (!app) throw new Error("The app root element is missing.");

startApp(app);

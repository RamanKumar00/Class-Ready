import "./styles.css";
import { startApp } from "./ui";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("The app root element is missing.");

startApp(app);

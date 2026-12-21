import { createApp } from "vue";
import "./styles/theme.css";
import { i18n } from "./i18n";
import { installNativeDesktopGuard } from "./core/nativeDesktopGuard";
import App from "./App.vue";

installNativeDesktopGuard();
createApp(App).use(i18n).mount("#app");

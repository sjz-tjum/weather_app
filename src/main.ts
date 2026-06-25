import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/styles.css'

// 创建应用并挂载路由
createApp(App).use(router).mount('#app')

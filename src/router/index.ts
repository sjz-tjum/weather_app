import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import HomeView from '../views/HomeView.vue'

// 路由表：首页（城市列表）与城市详情页
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/city/:id',
    name: 'detail',
    // 详情页按需懒加载
    component: () => import('../views/DetailView.vue'),
    props: true
  }
]

const router = createRouter({
  // 使用 hash 模式，便于在 Vercel 等静态托管直接刷新不 404
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    // 切换路由时回到顶部
    return { top: 0 }
  }
})

export default router

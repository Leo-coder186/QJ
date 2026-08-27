import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/explore' },
  { path: '/explore', name: 'explore', component: () => import('../views/ExploreView.vue'), meta: { title: '探索路线', icon: '🗺️' } },
  { path: '/plan', name: 'plan', component: () => import('../views/PlanView.vue'), meta: { title: '路线规划', icon: '🧭' } },
  { path: '/stories', name: 'stories', component: () => import('../views/StoriesView.vue'), meta: { title: '时空故事', icon: '📖' } },
  { path: '/photo', name: 'photo', component: () => import('../views/PhotoView.vue'), meta: { title: '卡通合影', icon: '📸' } },
  { path: '/profile', name: 'profile', component: () => import('../views/ProfileView.vue'), meta: { title: '我的', icon: '👤' } }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router

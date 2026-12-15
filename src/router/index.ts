// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router';
import { installAuthGuard } from './guards';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue'), meta: { guestOnly: true } },
    { path: '/login', name: 'login', component: () => import('@/views/AuthView.vue'), props: { mode: 'login' }, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: () => import('@/views/AuthView.vue'), props: { mode: 'register' }, meta: { guestOnly: true } },
    { path: '/post-login', name: 'post-login', component: () => import('@/views/PostLoginView.vue'), meta: { requiresAuth: true } },
    { path: '/project-list', name: 'project-list', component: () => import('@/views/ProjectListView.vue'), meta: { requiresAuth: true } },
    { path: '/editor/:id', name: 'project-editor', component: () => import('@/views/ProjectEditorView.vue'), meta: { requiresAuth: true } },
    { path: '/editor', name: 'editor', component: () => import('@/views/CollaborativeEditorView.vue'), meta: { requiresAuth: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
});

installAuthGuard(router);

export default router;

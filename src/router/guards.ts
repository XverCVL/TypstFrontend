import type { Router } from 'vue-router';

export const AUTH_TOKEN_KEY = 'auth_token';

export function installAuthGuard(router: Router) {
  router.beforeEach((to) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (to.meta.requiresAuth && !token) return '/login';
    if (to.meta.guestOnly && token) return '/project-list';
  });
}

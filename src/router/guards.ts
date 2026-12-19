import type { Router } from 'vue-router';
import { checkAuth } from '@/api';

export function installAuthGuard(router: Router) {
  router.beforeEach(async (to) => {
    const needsCheck = Boolean(to.meta.requiresAuth || to.meta.guestOnly);
    if (!needsCheck) return true;

    const isAuthenticated = await checkAuth();

    if (to.meta.requiresAuth && !isAuthenticated) return '/login';
    if (to.meta.guestOnly && isAuthenticated) return '/project-list';

    return true
  });
}

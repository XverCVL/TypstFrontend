// src/router.ts
import { createRouter, createWebHistory } from 'vue-router';
import Home from './Home.vue';
import Login from './Login.vue';
import Register from './Register.vue';
import PostLogin from './PostLogin.vue';
import ProjectList from './ProjectList.vue';
import NotFound from './NotFound.vue';
import Editor from './TextEditor.vue';
import ProjectEditor from './ProjectEditor.vue';

const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/', name: 'home', component: Home, meta: { guestOnly: true } },
        { path: '/login', name: 'login', component: Login, meta: { guestOnly: true } },
        { path: '/register', name: 'register', component: Register, meta: { guestOnly: true } },
        {
            path: '/post-login',
            name: 'post-login',
            component: PostLogin,
            meta: { requiresAuth: true },
        },
        {
            path: '/project-list',
            name: 'project-list',
            component: ProjectList,
            meta: { requiresAuth: true },
        },
        {
            path: '/editor/:id',
            name: 'project-editor',
            component: ProjectEditor,
            meta: { requiresAuth: true },
        },
        {
            path: '/editor',
            name: 'editor',
            component: Editor,
            meta: { requiresAuth: true },
        },

        {
            path: '/:pathMatch(.*)*',
            name: 'not-found',
            component: NotFound,
        },
    ],
});

router.beforeEach((to) => {
    const token = localStorage.getItem('auth_token');
    if (to.meta.requiresAuth && !token) {
        return '/login';
    }

    if (to.meta.guestOnly && token) {
        return '/post-login';
    }
});

export default router;
// app.js
class BlogApp {
    constructor() {
        // Безопасная инициализация после загрузки DOM
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    init() {
        this.setupEventListeners();
        this.setupHTMXHandlers();
        this.setupAnimations();
        this.setupBootstrapComponents();
        console.log('🚀 Blog App initialized');
    }

    // ========================
    // ОБРАБОТЧИКИ СОБЫТИЙ
    // ========================

    setupEventListeners() {
        this.setupPostCreationHandlers();
        this.setupNavigationHandlers();
        this.setupFormHandlers();
        this.setupNotificationHandlers();
        this.setupGlobalHandlers();
    }

    setupPostCreationHandlers() {
        // Делегирование событий для динамически добавляемых элементов
        document.addEventListener('click', (e) => {
            const target = e.target;

            if (target.matches('#createPostBtn, #createFirstPostBtn') ||
                target.closest('#createPostBtn, #createFirstPostBtn')) {
                e.preventDefault();
                this.showPostForm();
            }

            if (target.matches('#cancelBtn, .btn-secondary') ||
                target.closest('#cancelBtn, .btn-secondary')) {
                e.preventDefault();
                this.hidePostForm();
            }
        });
    }

    setupNavigationHandlers() {
        // Плавная прокрутка для якорных ссылок
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[href^="#"]');
            if (!link) return;

            e.preventDefault();
            const targetId = link.getAttribute('href');
            const target = document.querySelector(targetId);

            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });

        // Обновляем активный пункт меню
        this.setActiveNavItem();

        // Обновляем при изменении URL (для SPA-like поведения)
        window.addEventListener('popstate', () => this.setActiveNavItem());
    }

    setupFormHandlers() {
        // Валидация в реальном времени с дебаунсингом
        const validateField = this.debounce((field) => {
            this.validateField(field);
        }, 300);

        document.addEventListener('input', (e) => {
            if (e.target.matches('input, textarea')) {
                validateField(e.target);
            }
        });

        // Подтверждение опасных действий
        document.addEventListener('submit', (e) => {
            const form = e.target;
            if (form.hasAttribute('data-confirm')) {
                if (!confirm(form.getAttribute('data-confirm'))) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                }
            }
        });

        // Обработка успешной отправки форм
        document.addEventListener('submit', (e) => {
            const form = e.target;
            if (form.id === 'newPostForm') {
                this.onPostFormSubmit(form);
            }
        });
    }

    setupNotificationHandlers() {
        // Автозакрытие уведомлений
        document.querySelectorAll('.alert[data-auto-dismiss]').forEach(alert => {
            const delay = parseInt(alert.getAttribute('data-auto-dismiss')) || 5000;
            setTimeout(() => this.dismissAlert(alert), delay);
        });

        // Ручное закрытие уведомлений
        document.addEventListener('click', (e) => {
            const closeBtn = e.target.closest('.alert .btn-close, [data-bs-dismiss="alert"]');
            if (closeBtn) {
                e.preventDefault();
                const alert = closeBtn.closest('.alert');
                this.dismissAlert(alert);
            }
        });
    }

    setupGlobalHandlers() {
        // Обработка кнопок с индикацией загрузки
        document.addEventListener('click', (e) => {
            const button = e.target.closest('[data-loading]');
            if (button && !button.disabled) {
                this.showButtonLoading(button);
            }
        });

        // ESC для закрытия форм
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hidePostForm();
            }
        });
    }

    // ========================
    // HTMX ОБРАБОТЧИКИ
    // ========================

    setupHTMXHandlers() {
        if (typeof htmx === 'undefined') {
            console.warn('⚠️ HTMX not found, skipping HTMX handlers.');
            return;
        }

        // Добавляем CSRF токен ко всем HTMX запросам
        htmx.defineExtension('csrf', {
            onEvent: function (name, evt) {
                if (name === 'htmx:configRequest') {
                    const token = document.querySelector('meta[name="_csrf"]')?.content;
                    const header = document.querySelector('meta[name="_csrf_header"]')?.content;
                    if (token && header) {
                        evt.detail.headers[header] = token;
                    }
                }
            }
        });

        document.addEventListener('htmx:configRequest', (e) => this.onHTMXRequestStart(e));
        document.addEventListener('htmx:afterRequest', (e) => this.onHTMXRequestEnd(e));
        document.addEventListener('htmx:afterSwap', (e) => this.onHTMXContentSwap(e));
        document.addEventListener('htmx:responseError', (e) => this.onHTMXError(e));
        document.addEventListener('htmx:beforeSwap', (e) => this.onHTMXBeforeSwap(e));
    }

    onHTMXRequestStart(e) {
        const target = e.detail?.target;
        if (!target) return;

        target.classList.add('loading');
        this.showLoadingIndicator(target);
        console.log(`🔄 HTMX request started: ${e.detail.pathInfo?.requestPath}`);
    }

    onHTMXRequestEnd(e) {
        const target = e.detail?.target;
        if (!target) return;

        target.classList.remove('loading');
        this.hideLoadingIndicator(target);

        if (e.detail.success) {
            console.log(`✅ HTMX request successful: ${e.detail.pathInfo?.requestPath}`);
        }
    }

    onHTMXBeforeSwap(e) {
        // Можем модифицировать ответ перед вставкой
        if (e.detail.xhr.status >= 400) {
            console.error('❌ HTMX server error:', e.detail.xhr.status, e.detail.xhr.responseText);
        }
    }

    onHTMXContentSwap(e) {
        const target = e.detail?.target;
        if (!target) return;

        // Анимируем новый контент
        this.animateNewContent(target);

        // Обработка специфичных сценариев
        if (target.id === 'postsList') {
            this.handlePostsListUpdate(e);
        }

        // Обновляем навигацию и компоненты
        this.setActiveNavItem();
        this.setupBootstrapComponents();
    }

    onHTMXError(e) {
        console.error('❌ HTMX request failed:', e.detail);
        this.showNotification('❌ Произошла ошибка при выполнении запроса. Пожалуйста, попробуйте еще раз.', 'error');
    }

    handlePostsListUpdate(e) {
        if (e.detail.pathInfo?.requestPath === '/posts' && e.detail.xhr.status === 200) {
            this.hidePostForm();
            this.showNotification('✅ Пост успешно создан!', 'success');
        }
    }

    // ========================
    // АНИМАЦИИ
    // ========================

    setupAnimations() {
        this.animateOnScroll();
        this.setupCardAnimations();
        this.setupPageTransitions();
    }

    animateOnScroll() {
        if (!('IntersectionObserver' in window)) return;

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                    obs.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '50px'
        });

        // Наблюдаем за карточками и другими элементами
        document.querySelectorAll('.post-card, .card, .alert').forEach(el => {
            observer.observe(el);
        });
    }

    setupCardAnimations() {
        // Более плавные hover-анимации
        document.addEventListener('mouseover', (e) => {
            const card = e.target.closest('.post-card, .card');
            if (card) {
                card.style.transition = 'all 0.3s ease';
            }
        }, true);
    }

    setupPageTransitions() {
        // Плавное появление страницы
        document.documentElement.style.opacity = '0';
        requestAnimationFrame(() => {
            document.documentElement.style.transition = 'opacity 0.3s ease';
            document.documentElement.style.opacity = '1';
        });
    }

    animateNewContent(container) {
        const newElements = container.querySelectorAll('.post-card:not(.fade-in), .card:not(.fade-in)');
        newElements.forEach((el, i) => {
            el.style.animationDelay = `${i * 0.1}s`;
            el.classList.add('fade-in');
        });
    }

    // ========================
    // ФОРМЫ
    // ========================

    showPostForm() {
        const formContainer = document.getElementById('postFormContainer');
        const form = document.getElementById('newPostForm');
        if (!formContainer || !form) {
            console.warn('❌ Post form elements not found');
            return;
        }

        formContainer.style.display = 'block';

        // Плавная прокрутка к форме
        requestAnimationFrame(() => {
            formContainer.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        });

        // Фокус на первое поле
        const firstInput = form.querySelector('input, textarea');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 350);
        }

        console.log('📝 Post form shown');
    }

    hidePostForm() {
        const formContainer = document.getElementById('postFormContainer');
        const form = document.getElementById('newPostForm');
        if (!formContainer || !form) return;

        formContainer.style.display = 'none';
        form.reset();

        // Сбрасываем валидацию
        form.querySelectorAll('.is-valid, .is-invalid').forEach(field => {
            field.classList.remove('is-valid', 'is-invalid');
        });

        console.log('📝 Post form hidden');
    }

    onPostFormSubmit(form) {
        // Дополнительная валидация перед отправкой
        const isValid = form.checkValidity();
        if (!isValid) {
            form.reportValidity();
            return;
        }

        // Показываем индикатор отправки
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            this.showButtonLoading(submitBtn);
        }
    }

    validateField(field) {
        const isValid = field.checkValidity();
        const isEmpty = field.value.trim() === '';

        if (isEmpty) {
            field.classList.remove('is-valid', 'is-invalid');
            return;
        }

        field.classList.toggle('is-valid', isValid);
        field.classList.toggle('is-invalid', !isValid);
    }

    // ========================
    // УВЕДОМЛЕНИЯ
    // ========================

    showNotification(message, type = 'info') {
        const typeConfig = {
            success: { class: 'alert-success', icon: '✅' },
            error: { class: 'alert-danger', icon: '❌' },
            warning: { class: 'alert-warning', icon: '⚠️' },
            info: { class: 'alert-info', icon: 'ℹ️' }
        };

        const config = typeConfig[type] || typeConfig.info;
        const alertId = `notification-${Date.now()}`;

        const html = `
            <div id="${alertId}" class="alert ${config.class} alert-dismissible fade show" role="alert">
                ${config.icon} ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;

        const main = document.querySelector('main .container');
        if (!main) return;

        // Вставляем перед первым элементом в main
        main.insertAdjacentHTML('afterbegin', html);

        // Автоматическое скрытие
        setTimeout(() => {
            this.dismissAlert(document.getElementById(alertId));
        }, 5000);

        console.log(`📢 Notification shown: ${type} - ${message}`);
    }

    dismissAlert(alert) {
        if (!alert) return;

        alert.classList.remove('show');
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 300);
    }

    // ========================
    // BOOTSTRAP КОМПОНЕНТЫ
    // ========================

    setupBootstrapComponents() {
        if (typeof bootstrap === 'undefined') {
            console.warn('⚠️ Bootstrap not loaded, skipping component initialization.');
            return;
        }

        // Инициализация тултипов
        const tooltipElements = document.querySelectorAll('[data-bs-toggle="tooltip"]');
        tooltipElements.forEach(el => {
            new bootstrap.Tooltip(el);
        });

        // Инициализация поповеров
        const popoverElements = document.querySelectorAll('[data-bs-toggle="popover"]');
        popoverElements.forEach(el => {
            new bootstrap.Popover(el);
        });
    }

    // ========================
    // ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
    // ========================

    setActiveNavItem() {
        const currentPath = window.location.pathname;
        const navLinks = document.querySelectorAll('.navbar-nav .nav-link[href]');

        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            const isActive = href === currentPath ||
                (currentPath === '/' && href === '/') ||
                (currentPath.startsWith(href) && href !== '/');

            link.classList.toggle('active', isActive);
            link.style.background = isActive ? 'rgba(255, 255, 255, 0.2)' : '';
        });
    }

    showLoadingIndicator(element) {
        if (!element) return;

        const spinner = document.createElement('span');
        spinner.className = 'htmx-indicator spinner-border spinner-border-sm ms-2';
        spinner.setAttribute('aria-hidden', 'true');

        element.appendChild(spinner);
        element.disabled = true;
    }

    hideLoadingIndicator(element) {
        if (!element) return;

        const spinner = element.querySelector('.htmx-indicator');
        if (spinner) {
            spinner.remove();
        }
        element.disabled = false;
    }

    showButtonLoading(button) {
        const originalText = button.innerHTML;
        const duration = parseInt(button.getAttribute('data-loading')) || 2000;

        button.innerHTML = `
            <span class="spinner-border spinner-border-sm" role="status"></span>
            Загрузка...
        `;
        button.disabled = true;

        setTimeout(() => {
            button.innerHTML = originalText;
            button.disabled = false;
        }, duration);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    formatDate(dateString) {
        try {
            return new Date(dateString).toLocaleDateString('ru-RU', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return dateString;
        }
    }
}

// ========================
// ГЛОБАЛЬНАЯ ИНИЦИАЛИЗАЦИЯ
// ========================

// Создаем глобальный экземпляр приложения
window.blogApp = new BlogApp();

// Глобальные функции для вызова из HTML
window.showPostForm = () => window.blogApp?.showPostForm();
window.hidePostForm = () => window.blogApp?.hidePostForm();
window.showNotification = (msg, type) => window.blogApp?.showNotification(msg, type);

// Экспортируем для использования в других модулях (если нужно)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BlogApp;
}
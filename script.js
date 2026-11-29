document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('header');
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('nav ul li a');
    const backToTopBtn = document.getElementById('backToTop');
    const revealElements = document.querySelectorAll('.reveal');

    /* ============================================================
       1. 精准平滑滚动（解决吸顶导航栏遮挡问题）
       ============================================================ */
    navLinks.forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);

            if (targetSection) {
                // 动态获取当前导航栏的高度（因为滚动后高度会变窄）
                const headerHeight = header.offsetHeight;
                const targetPosition = targetSection.getBoundingClientRect().top + window.pageYOffset - headerHeight;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    /* ============================================================
       2. 滚动监听器（并合处理：导航背景渐变、返回顶部显隐、高亮追踪）
       ============================================================ */
    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;

        // 【功能：导航栏背景渐变】超过 30 像素即变磨砂玻璃
        if (scrollY > 30) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }

        // 【功能：返回顶部按钮】超过 400 像素显示
        if (scrollY > 400) {
            backToTopBtn.classList.add('show');
        } else {
            backToTopBtn.classList.remove('show');
        }

        // 【功能：导航栏滚动高亮 (Scroll Spy)】
        let currentSectionId = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - header.offsetHeight - 40;
            // 只要滚过该区域的头部，就把当前激活 ID 设为此区域
            if (scrollY >= sectionTop) {
                currentSectionId = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${currentSectionId}`) {
                link.classList.add('active');
            }
        });
    });

    /* ============================================================
       3. 元素滚动淡入（基于现代高效的 IntersectionObserver）
       ============================================================ */
    const observerOptions = {
        root: null,         // 相对视口滚动
        threshold: 0.15,    // 元素露出 15% 的时候触发动画
        rootMargin: '0px 0px -20px 0px' // 视口底部稍微收缩，防止刚露头就闪现
    };

    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                // 触发后立即注销监听，保证动画只执行一次，避免重复滚动时反复闪烁
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    revealElements.forEach(element => {
        revealObserver.observe(element);
    });

    /* ============================================================
       4. 返回顶部按钮点击事件
       ============================================================ */
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
});

function startConstellation(canvas) {
    const context = canvas.getContext('2d');
    if (!context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const particles = [];
    const pointerRadius = 180;
    const connectionRadius = 112;
    let pointer = null;
    let width;
    let height;
    let frame;
    let previousTime;

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        const count = Math.min(140, Math.max(24, Math.round(width * height / 7200)));
        particles.length = Math.min(particles.length, count);
        while (particles.length < count) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 5 + Math.random() * 9;
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: 0.9 + Math.random() * 1.05,
                activity: 0
            });
        }
    }

    function draw(time) {
        const elapsed = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.05);
        previousTime = time;
        context.clearRect(0, 0, width, height);
        const nearby = [];

        for (const particle of particles) {
            particle.x = (particle.x + particle.vx * elapsed + width) % width;
            particle.y = (particle.y + particle.vy * elapsed + height) % height;
            const target = pointer
                ? Math.max(0, 1 - Math.hypot(particle.x - pointer.x, particle.y - pointer.y) / pointerRadius)
                : 0;
            const response = target > particle.activity ? 12 : 3;
            particle.activity += (target - particle.activity) * (1 - Math.exp(-elapsed * response));
            if (particle.activity > 0.015) nearby.push(particle);
        }

        context.strokeStyle = '#4377ba';
        for (let i = 0; i < nearby.length; i++) {
            const first = nearby[i];
            for (let j = i + 1; j < nearby.length; j++) {
                const second = nearby[j];
                const distance = Math.hypot(first.x - second.x, first.y - second.y);
                if (distance >= connectionRadius) continue;

                context.globalAlpha = 0.58 * Math.min(first.activity, second.activity) * (1 - distance / connectionRadius);
                context.beginPath();
                context.moveTo(first.x, first.y);
                context.lineTo(second.x, second.y);
                context.stroke();
            }
        }

        context.fillStyle = '#315d96';
        for (const particle of particles) {
            context.globalAlpha = 0.22 + particle.activity * 0.55;
            context.beginPath();
            context.arc(particle.x, particle.y, particle.radius + particle.activity, 0, Math.PI * 2);
            context.fill();
        }
        context.globalAlpha = 1;
        frame = requestAnimationFrame(draw);
    }

    function clearPointer() {
        pointer = null;
    }

    function syncAnimation() {
        cancelAnimationFrame(frame);
        clearPointer();
        previousTime = undefined;
        if (reducedMotion.matches || document.hidden) return;

        resize();
        frame = requestAnimationFrame(draw);
    }

    window.addEventListener('pointermove', event => {
        pointer = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : null;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', clearPointer);
    window.addEventListener('blur', clearPointer);
    window.addEventListener('resize', syncAnimation);
    document.addEventListener('visibilitychange', syncAnimation);
    reducedMotion.addEventListener('change', syncAnimation);
    syncAnimation();
}

const constellation = document.querySelector('.particle-constellation');
if (constellation) startConstellation(constellation);

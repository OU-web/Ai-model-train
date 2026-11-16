import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

// Motion tokens
const tokens = {
    duration: {
        micro: 0.25,
        ui: 0.5,
        section: 1,
        hero: 2,
        bloom: 1.5
    },
    ease: {
        entrance: 'power3.out',
        exit: 'power2.in',
        scrub: 'none'
    }
};

// Reduced motion check
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (prefersReducedMotion) {
    gsap.defaults({ ease: 'none', duration: 0 });
    ScrollTrigger.defaults({ scrub: 0 });
}

// Initialize Lenis smooth scroll
let lenis;
function initLenis() {
    lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        mouseMultiplier: 1,
        smoothTouch: false,
        touchMultiplier: 2,
    });

    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Sync Lenis with GSAP ScrollTrigger
    gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
}

// Initialize Three.js 3D coffee scene
let scene, camera, renderer, coffeeGroup, particles;
let mouseX = 0, mouseY = 0;

function initThreeJS() {
    const container = document.getElementById('webgl-container');
    if (!container) return;

    // Scene setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1614);
    scene.fog = new THREE.Fog(0x1a1614, 10, 30);

    // Camera
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 12;

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Create coffee bean geometry
    coffeeGroup = new THREE.Group();
    scene.add(coffeeGroup);

    // Bean 1 - Main bean
    const beanGeometry = new THREE.SphereGeometry(2.5, 64, 64);
    const beanMaterial = new THREE.MeshStandardMaterial({
        color: 0x5a4a42,
        roughness: 0.85,
        metalness: 0.1,
    });
    const bean = new THREE.Mesh(beanGeometry, beanMaterial);
    bean.scale.set(1, 0.9, 0.7); // Flattened sphere for bean shape
    coffeeGroup.add(bean);

    // Bean 2 - Floating secondary bean
    const bean2 = new THREE.Mesh(beanGeometry, beanMaterial.clone());
    bean2.scale.set(0.8, 0.72, 0.56);
    bean2.position.set(4, 2, -2);
    bean2.rotation.set(0.5, 1, 0.5);
    coffeeGroup.add(bean2);

    // Bean 3 - Smaller bean
    const bean3 = new THREE.Mesh(beanGeometry, beanMaterial.clone());
    bean3.scale.set(0.5, 0.45, 0.35);
    bean3.position.set(-3, -1, -3);
    bean3.rotation.set(-0.3, -0.5, 0.3);
    coffeeGroup.add(bean3);

    // Particle system - "coffee dust"
    const particleCount = 200;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 20;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
        sizes[i] = Math.random() * 0.15;
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const particleMaterial = new THREE.PointsMaterial({
        color: 0x8fa685,
        size: 0.1,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
    });

    particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x6b7a61, 2, 50);
    pointLight1.position.set(5, 5, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x8fa685, 1.5, 50);
    pointLight2.position.set(-5, -3, 5);
    scene.add(pointLight2);

    const rimLight = new THREE.SpotLight(0xffffff, 3, 50, 0.5, 0.5, 1);
    rimLight.position.set(0, 10, 0);
    rimLight.lookAt(0, 0, 0);
    scene.add(rimLight);

    // Mouse interaction
    document.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    // Animation loop
    function animate() {
        requestAnimationFrame(animate);

        const time = Date.now() * 0.001;

        // Rotate coffee beans
        bean.rotation.y += 0.005;
        bean.rotation.x = Math.sin(time * 0.5) * 0.1;

        bean2.rotation.x += 0.003;
        bean2.rotation.y += 0.008;

        bean3.rotation.x -= 0.004;
        bean3.rotation.z += 0.006;

        // Gentle floating
        bean.position.y = Math.sin(time) * 0.1;
        bean2.position.y = Math.sin(time * 1.3) * 0.15 + 2;
        bean3.position.y = Math.sin(time * 0.8) * 0.08 - 1;

        // Rotate particle system
        particles.rotation.y = time * 0.1;

        // Interactive rotation based on mouse
        if (!prefersReducedMotion) {
            coffeeGroup.rotation.x += (mouseY * 0.3 - coffeeGroup.rotation.x) * 0.05;
            coffeeGroup.rotation.y += (mouseX * 0.5 - coffeeGroup.rotation.y) * 0.05;
        }

        renderer.render(scene, camera);
    }

    animate();

    // Handle resize
    window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Initialize GSAP animations
function initAnimations() {
    // Hero entrance
    const hero = document.getElementById('hero');
    const heroTitle = hero.querySelector('.hero-title');
    const heroSubtitle = hero.querySelector('.hero-subtitle');
    const scrollIndicator = hero.querySelector('.scroll-indicator');

    // Initial state
    gsap.set([heroTitle, heroSubtitle, scrollIndicator], { opacity: 0, y: 30 });

    // Hero entrance animation
    const heroTl = gsap.timeline({
        defaults: { ease: tokens.ease.entrance }
    });

    heroTl
        .to(heroTitle, { y: 0, opacity: 1, duration: tokens.duration.hero })
        .to(heroSubtitle, { y: 0, opacity: 1, duration: tokens.duration.section }, '-=0.8')
        .to(scrollIndicator, { y: 0, opacity: 1, duration: tokens.duration.section }, '-=0.5');

    // Parallax on scroll
    if (!prefersReducedMotion) {
        gsap.to(heroTitle, {
            yPercent: 40,
            ease: tokens.ease.scrub,
            scrollTrigger: {
                trigger: hero,
                start: 'top top',
                end: 'bottom top',
                scrub: 1
            }
        });

        gsap.to(scrollIndicator, {
            opacity: 0,
            y: -20,
            ease: tokens.ease.scrub,
            scrollTrigger: {
                trigger: hero,
                start: 'top center',
                end: 'bottom center',
                scrub: 1
            }
        });
    }

    // Process section
    initProcessSection();

    // Origin section
    initOriginSection();

    // Shop section
    initShopSection();

    // Scroll progress
    initScrollProgress();

    // Button interactions
    initButtons();
}

function initProcessSection() {
    const processSection = document.getElementById('process');
    const stages = processSection.querySelectorAll('.bloom-stage');

    // Pin the process section with proper scrub matching
    ScrollTrigger.create({
        trigger: processSection,
        start: 'top 70%',
        end: '+=400%',
        pin: true,
        pinSpacing: true,
        scrub: 1,
        anticipatePin: 1,
        onEnter: () => {
            stages.forEach((stage, index) => {
                gsap.to(stage, {
                    opacity: 1,
                    y: 0,
                    x: 0,
                    duration: tokens.duration.bloom,
                    ease: tokens.ease.entrance,
                    delay: index * 0.2
                });
            });
        },
        onLeaveBack: () => {
            stages.forEach((stage, index) => {
                gsap.to(stage, {
                    opacity: 0,
                    y: 60,
                    x: stage.classList.contains('active') ? 0 : (index % 2 === 0 ? -30 : 30),
                    duration: tokens.duration.ui,
                    ease: tokens.ease.exit,
                    delay: index * 0.05
                });
            });
        }
    });

    // Image scale animations for each stage
    stages.forEach((stage) => {
        const img = stage.querySelector('img');
        if (img) {
            gsap.to(img, {
                scale: 1,
                duration: tokens.duration.bloom,
                ease: 'power2.out',
                scrollTrigger: {
                    trigger: stage,
                    start: 'top center',
                    end: 'bottom center',
                    scrub: 1
                }
            });
        }
    });
}

function initOriginSection() {
    const originTrack = document.getElementById('origin-track');
    const originCards = originTrack.querySelectorAll('.origin-card');

    if (!originTrack || !originCards.length) return;

    // Calculate track width
    const trackWidth = originTrack.scrollWidth - window.innerWidth;

    // Horizontal scroll pin
    ScrollTrigger.create({
        trigger: '#origin',
        start: 'top top',
        end: '+=300%',
        pin: true,
        pinSpacing: true,
        scrub: 1,
        anticipatePin: 1,
        onEnter: () => {
            originCards.forEach((card, index) => {
                gsap.to(card, {
                    opacity: 1,
                    x: 0,
                    duration: tokens.duration.section,
                    ease: tokens.ease.entrance,
                    delay: index * 0.15
                });
            });
        },
        onLeaveBack: () => {
            originCards.forEach((card, index) => {
                gsap.to(card, {
                    opacity: 0,
                    x: index % 2 === 0 ? -60 : 60,
                    duration: tokens.duration.ui,
                    ease: tokens.ease.exit,
                    delay: index * 0.05
                });
            });
        }
    });

    // Animate track horizontal movement
    gsap.to(originTrack, {
        x: () => -trackWidth,
        ease: tokens.ease.scrub,
        scrollTrigger: {
            trigger: '#origin',
            start: 'top top',
            end: '+=300%',
            scrub: 1,
            invalidateOnRefresh: true
        }
    });
}

function initShopSection() {
    const shopSection = document.getElementById('shop');
    const shopContent = shopSection.querySelector('.shop-content');
    const productCards = shopSection.querySelectorAll('.product-card');

    ScrollTrigger.create({
        trigger: shopSection,
        start: 'top 75%',
        onEnter: () => {
            gsap.to(shopContent, {
                y: 0,
                opacity: 1,
                duration: tokens.duration.section,
                ease: tokens.ease.entrance
            });

            gsap.to(productCards, {
                y: 0,
                opacity: 1,
                stagger: 0.1,
                duration: tokens.duration.ui,
                ease: tokens.ease.entrance,
                scrollTrigger: {
                    trigger: shopContent,
                    start: 'top bottom',
                    end: 'bottom center',
                    scrub: 1
                }
            });
        },
        once: true
    });

    // Initial state
    gsap.set([shopContent, productCards], { y: 60, opacity: 0 });
}

function initScrollProgress() {
    const progressBar = document.getElementById('progress-bar');
    if (!progressBar) return;

    ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
            gsap.to(progressBar, {
                scaleX: self.progress,
                duration: 0.3,
                ease: 'power2.out',
                transformOrigin: 'left center'
            });
        }
    });

    // Initial state
    gsap.set(progressBar, { scaleX: 0, transformOrigin: 'left center' });
}

function initButtons() {
    const buttons = document.querySelectorAll('.btn');

    buttons.forEach(button => {
        if (prefersReducedMotion) return;

        button.addEventListener('mouseenter', () => {
            gsap.to(button, { scale: 1.05, duration: tokens.duration.micro, ease: 'power2.out' });
        });

        button.addEventListener('mouseleave', () => {
            gsap.to(button, { scale: 1, duration: tokens.duration.micro, ease: 'power2.in' });
        });

        button.addEventListener('mousedown', () => {
            gsap.to(button, { scale: 0.98, duration: tokens.duration.micro, ease: 'power2.out' });
        });

        button.addEventListener('mouseup', () => {
            gsap.to(button, { scale: 1.05, duration: tokens.duration.micro, ease: 'power2.out' });
        });
    });
}

// Initialize everything
document.addEventListener('DOMContentLoaded', () => {
    initThreeJS();
    initLenis();
    initAnimations();
    initButtons();
});

// Refresh ScrollTrigger on window load and resize
window.addEventListener('load', () => {
    ScrollTrigger.refresh();
});

window.addEventListener('resize', () => {
    ScrollTrigger.refresh();
});
const SPRING_STIFFNESS = 0.12;
const SPRING_DAMPING = 0.6;
const WOBBLE_FACTOR = 0.08;

class WobblyWindow {
    constructor(element, x, y) {
        this.element = element;
        
        // Current position (visual)
        this.x = x;
        this.y = y;
        
        // Target position
        this.targetX = this.x;
        this.targetY = this.y;
        
        // Velocity
        this.vx = 0;
        this.vy = 0;
        
        // Dragging state
        this.isDragging = false;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;
        
        // Scale state
        this.scale = 1;
        this.targetScale = 1;
        this.scaleV = 0;

        // 3D state
        this.z = 0;
        this.rotateY = 0;
        
        this.init();
    }
    
    init() {
        // Mouse/Touch events
        this.element.addEventListener('mousedown', this.onMouseDown.bind(this));
        this.element.addEventListener('touchstart', this.onMouseDown.bind(this), { passive: false });
        // Global mouse events are handled by the manager to avoid duplication
    }
    
    onMouseDown(e) {
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        this.isDragging = true;
        this.dragOffsetX = clientX - this.x;
        this.dragOffsetY = clientY - this.y;
            
    }
    
    update() {
        // Spring physics for position
        const ax = -SPRING_STIFFNESS * (this.x - this.targetX) - SPRING_DAMPING * this.vx;
        const ay = -SPRING_STIFFNESS * (this.y - this.targetY) - SPRING_DAMPING * this.vy;
        
        this.vx += ax;
        this.vy += ay;
        
        this.x += this.vx;
        this.y += this.vy;
        
        // Spring physics for scale
        const as = -SPRING_STIFFNESS * (this.scale - this.targetScale) - SPRING_DAMPING * this.scaleV;
        this.scaleV += as;
        this.scale += this.scaleV;
        
        // Calculate deformation based on velocity
        const maxSkew = 20;
        let skewX = -this.vx * WOBBLE_FACTOR * 5;
        let skewY = -this.vy * WOBBLE_FACTOR * 5;
        
        skewX = Math.max(Math.min(skewX, maxSkew), -maxSkew);
        skewY = Math.max(Math.min(skewY, maxSkew), -maxSkew);

        // Velocity-based stretch
        const speed = Math.sqrt(this.vx*this.vx + this.vy*this.vy);
        const maxStretch = 0.1;
        const stretchFactor = Math.min(speed * 0.005, maxStretch);
        
        const stretchX = 1 + (Math.abs(this.vx) * 0.005) - (Math.abs(this.vy) * 0.002);
        const stretchY = 1 + (Math.abs(this.vy) * 0.005) - (Math.abs(this.vx) * 0.002);

        // Combine base scale with velocity stretch
        const finalScaleX = this.scale * stretchX;
        const finalScaleY = this.scale * stretchY;

        this.element.style.transform = `
            translate3d(${this.x}px, ${this.y}px, 0)
            skew(${skewX}deg, ${skewY}deg)
            scale(${finalScaleX}, ${finalScaleY})
        `;
        
    }
}



export class WindowManager {
    constructor(el,x,y) {
        this.element ;
        
        this.isScrolling = false;
        
        this.init(el,x,y);
    }
    
    init(el,x,y) {
        this.element = new WobblyWindow(el,x,y);
        
        
        window.addEventListener('mousemove', (e) => this.onMouseMove(e));
        window.addEventListener('touchmove', (e) => this.onMouseMove(e), { passive: false });
        
        window.addEventListener('mouseup', () => this.onMouseUp());
        window.addEventListener('touchend', () => this.onMouseUp());
        
        requestAnimationFrame(() => this.animate());
    }
    
    onMouseMove(e) {
        if (e.cancelable && (this.isScrolling || this.element.isDragging)) {
            e.preventDefault();
        }

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        if (this.element.isDragging) {
            this.element.targetX = clientX - this.element.dragOffsetX;
            this.element.targetY = clientY - this.element.dragOffsetY;
        }
    }
    
    onMouseUp() {
        this.element.isDragging = false;
    }
    
    animate() {
        this.element.update();
        requestAnimationFrame(() => this.animate());
    }
}

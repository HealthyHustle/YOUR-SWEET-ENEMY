/* ==========================================================================
   ROMANTIC CINEMATIC AUDIO SYSTEM (WEB AUDIO API & MP3)
   ========================================================================== */
class RomanticAudio {
    constructor() {
        this.ctx = null;
        this.synthActive = false;
        this.audioElement = null;
        this.masterGain = null;
        this.delayNode = null;
        this.delayFeedback = null;
        this.delayFilter = null;
        this.isPlaying = false;

        this.melodyTimer = null;
        this.chordTimer = null;

        // Lush cinematic chord progression: Am7 -> Fmaj7 -> Cmaj7 -> G6
        // Chords defined as MIDI notes
        this.chords = [
            [57, 60, 64, 67], // Am7 (A3, C4, E4, G4)
            [53, 57, 60, 64], // Fmaj7 (F3, A3, C4, E4)
            [48, 52, 55, 59], // Cmaj7 (C3, E3, G3, B3)
            [55, 59, 62, 66]  // G6 (G3, B3, D4, F#4)
        ];
        this.chordIndex = 0;
    }

    init() {
        if (this.ctx) return;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        this.ctx = new AudioContext();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.14, this.ctx.currentTime); // Gentle default volume

        // Premium echo/delay system for ambient spaciousness
        this.delayNode = this.ctx.createDelay(2.0);
        this.delayFeedback = this.ctx.createGain();
        this.delayFilter = this.ctx.createBiquadFilter();

        this.delayNode.delayTime.setValueAtTime(0.65, this.ctx.currentTime); // Dreamy echo
        this.delayFeedback.gain.setValueAtTime(0.42, this.ctx.currentTime); // Soft feed
        this.delayFilter.type = 'lowpass';
        this.delayFilter.frequency.setValueAtTime(900, this.ctx.currentTime); // Warm filter

        // Feedback route: Source -> Delay -> Feedback Gain -> Filter -> Delay
        this.delayNode.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayFilter);
        this.delayFilter.connect(this.delayNode);

        // Global connections
        this.masterGain.connect(this.ctx.destination);
        this.delayNode.connect(this.masterGain);
    }

    start() {
        this.init();
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        // Attempt to load and play local MP3
        this.audioElement = new Audio();
        this.audioElement.src = 'assets/music.mp3';
        this.audioElement.loop = true;
        this.audioElement.volume = 0.5;

        try {
            const mediaSource = this.ctx.createMediaElementSource(this.audioElement);
            mediaSource.connect(this.masterGain);

            this.audioElement.play()
                .then(() => {
                    this.isPlaying = true;
                    this.synthActive = false;
                    console.log("Local cinematic MP3 loaded successfully.");
                })
                .catch(err => {
                    this.activateSynthesisFallback();
                });
        } catch (e) {
            this.activateSynthesisFallback();
        }
    }

    activateSynthesisFallback() {
        console.log("Activating high-fidelity Web Audio synthesis for cinematic background music.");
        this.synthActive = true;
        this.isPlaying = true;
        this.startSynthesisLoop();
    }

    stop() {
        this.isPlaying = false;
        if (this.audioElement && !this.synthActive) {
            this.audioElement.pause();
        }
        this.stopSynthesisLoop();
    }

    fadeVolume(targetValue, duration) {
        if (!this.ctx || !this.masterGain) return;

        // Cancel scheduled parameters and fade volume smoothly
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, this.ctx.currentTime);
        this.masterGain.gain.linearRampToValueAtTime(targetValue, this.ctx.currentTime + duration);
    }

    // High quality soft acoustic/pluck synthesizer bell
    playSynthesizerNote(midiNote, time, duration, volume = 0.5, type = 'sine') {
        if (!this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        const freq = 440 * Math.pow(2, (midiNote - 69) / 12);
        osc.type = type;
        osc.frequency.setValueAtTime(freq, time);

        // Acoustic pluck curve: ultra-fast attack, smooth decay
        gainNode.gain.setValueAtTime(0, time);
        gainNode.gain.linearRampToValueAtTime(volume, time + 0.04);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);

        osc.connect(gainNode);
        gainNode.connect(this.masterGain);
        gainNode.connect(this.delayNode); // Send to spacious delay loop

        osc.start(time);
        osc.stop(time + duration);
    }

    startSynthesisLoop() {
        this.stopSynthesisLoop(); // Reset loops

        // 1. Dreamy pluck melody scheduler
        const scheduleMelody = () => {
            if (!this.isPlaying || !this.synthActive) return;

            const now = this.ctx.currentTime;
            const currentChord = this.chords[this.chordIndex];

            // Pentatonic scale degrees from root note transposed to high bells (2 octaves up)
            const root = currentChord[0] + 24;
            const scale = [root, root + 2, root + 4, root + 7, root + 9, root + 11, root + 12];
            const randomMelodyNote = scale[Math.floor(Math.random() * scale.length)];

            // Soft high bell plucks
            this.playSynthesizerNote(randomMelodyNote, now, 2.5, 0.03, 'sine');

            // Dynamic romantic spacing between notes
            const nextNoteDelay = [900, 1300, 1800, 2600][Math.floor(Math.random() * 4)];
            this.melodyTimer = setTimeout(scheduleMelody, nextNoteDelay);
        };

        // 2. Soft chord pad scheduler
        const scheduleChords = () => {
            if (!this.isPlaying || !this.synthActive) return;

            const now = this.ctx.currentTime;
            const currentChord = this.chords[this.chordIndex];

            // Play gentle chord pads (warm triangle waves, low frequency)
            currentChord.forEach(note => {
                this.playSynthesizerNote(note + 12, now, 6.5, 0.012, 'triangle');
            });

            // Progress to next chord
            this.chordIndex = (this.chordIndex + 1) % this.chords.length;
            this.chordTimer = setTimeout(scheduleChords, 5500); // 5.5s chord changes
        };

        scheduleChords();
        scheduleMelody();
    }

    stopSynthesisLoop() {
        if (this.melodyTimer) clearTimeout(this.melodyTimer);
        if (this.chordTimer) clearTimeout(this.chordTimer);
    }
}

const audio = new RomanticAudio();

// Music Control Binding
const musicBtn = document.getElementById('musicBtn');

musicBtn.addEventListener('click', () => {
    if (audio.isPlaying) {
        audio.stop();
        musicBtn.classList.add('paused');
    } else {
        audio.start();
        musicBtn.classList.remove('paused');
    }
});

// Autoplay trigger on first touch/click (browser security policy override)
document.addEventListener('click', function triggerAutoplay() {
    if (!audio.isPlaying && musicBtn.classList.contains('paused')) {
        audio.start();
        musicBtn.classList.remove('paused');
    }
    document.removeEventListener('click', triggerAutoplay);
}, { once: true });


/* ==========================================================================
   DYNAMIC SPARKLING CANVAS BOKEH & LIGHTS
   ========================================================================== */
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');

let particles = [];
const particleCount = 50;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class BokehParticle {
    constructor() {
        this.reset();
        this.y = Math.random() * canvas.height; // Distribute on startup
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + Math.random() * 30;
        this.size = Math.random() * 7 + 2.5; // Soft cinematic bokeh sizes
        this.speedY = -(Math.random() * 0.4 + 0.15); // Move slowly upwards
        this.speedX = Math.sin(Math.random() * Math.PI) * 0.1;
        this.opacity = Math.random() * 0.45 + 0.15;
        this.maxOpacity = this.opacity;
        this.fadeSpeed = 0.003 + Math.random() * 0.003;
    }

    update() {
        this.y += this.speedY;
        this.x += this.speedX;

        // Gentle cinematic swaying
        this.speedX += (Math.random() - 0.5) * 0.015;

        // Keep within horizontal bounds
        if (this.x < 0) this.x = canvas.width;
        if (this.x > canvas.width) this.x = 0;

        // Reset once fully out of top frame
        if (this.y < -this.size) {
            this.reset();
        }
    }

    draw() {
        ctx.beginPath();
        // Luxurious radial glow gradient for sparkling bokeh
        const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        grad.addColorStop(0, `rgba(255, 255, 255, ${this.opacity})`);
        grad.addColorStop(0.3, `rgba(254, 182, 193, ${this.opacity * 0.85})`);
        grad.addColorStop(0.8, `rgba(216, 180, 254, ${this.opacity * 0.3})`);
        grad.addColorStop(1, 'rgba(216, 180, 254, 0)');

        ctx.fillStyle = grad;
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Instantiate particles
for (let i = 0; i < particleCount; i++) {
    particles.push(new BokehParticle());
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.update();
        p.draw();
    });
    requestAnimationFrame(animateParticles);
}
animateParticles();


/* ==========================================================================
   CINEMATIC FLOATING HEARTS (🤍 Engine)
   ========================================================================== */
const heartsContainer = document.getElementById('heartsContainer');
const cinematicHeartsContainer = document.getElementById('cinematicHeartsContainer');

function generateHeart(options = {}) {
    const {
        x = null,
        y = null,
        isClickBurst = false,
        container = heartsContainer,
        sizeScale = 1.0,
        customClass = ''
    } = options;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 32 29.6');
    svg.classList.add('floating-heart');
    if (customClass) svg.classList.add(customClass);

    // Heart Path Node
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M23.6,0c-3.4,0-6.3,2.7-7.6,5.6C14.7,2.7,11.8,0,8.4,0C3.8,0,0,3.8,0,8.4c0,9.4,9.5,11.9,16,21.2c6.1-9.3,16-12.1,16-21.2C32,3.8,28.2,0,23.6,0z');
    svg.appendChild(path);

    // Placement details
    const startX = x !== null ? x : Math.random() * window.innerWidth;
    const startY = y !== null ? y : window.innerHeight + 60;

    const size = isClickBurst
        ? (Math.random() * 18 + 12) * sizeScale
        : (Math.random() * 26 + 10) * sizeScale;

    const duration = isClickBurst
        ? (Math.random() * 2.8 + 1.8)
        : (Math.random() * 7.5 + 4.5);

    const scale = Math.random() * 0.7 + 0.35;
    const rotation = Math.random() * 60 - 30; // -30deg to +30deg swing

    // Curated premium pastel color themes
    const romanticColors = [
        '#FFFFFF', // Pearl White (🤍)
        '#FFB6C1', // Soft Pink
        '#FFC0CB', // Blush Pink
        '#D8B4FE', // Lavender
        '#A5D8FF', // Baby Blue
        '#E8B4A0'  // Rose Gold
    ];
    const fill = romanticColors[Math.floor(Math.random() * romanticColors.length)];

    svg.style.left = `${startX - size / 2}px`;
    svg.style.top = `${startY}px`;
    svg.style.width = `${size}px`;
    svg.style.height = `${size}px`;
    svg.style.fill = fill;

    // Glow effect for a truly cinematic atmosphere
    svg.style.filter = fill === '#FFFFFF'
        ? 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.8))'
        : `drop-shadow(0 0 6px ${fill}bf)`;

    svg.style.opacity = Math.random() * 0.45 + 0.3;

    // Linear smooth translation in CSS transition
    svg.style.transition = `transform ${duration}s cubic-bezier(0.1, 0.4, 0.15, 1), opacity ${duration}s ease-out, top ${duration}s linear`;

    container.appendChild(svg);

    // Trigger floating motion
    setTimeout(() => {
        const driftX = (Math.random() * 180 - 90);
        svg.style.top = isClickBurst ? `${startY - 380}px` : `-80px`;
        svg.style.opacity = '0';
        svg.style.transform = `translateX(${driftX}px) scale(${scale * 1.6}) rotate(${rotation * 2}deg)`;
    }, 40);

    // Auto remove SVG
    setTimeout(() => {
        svg.remove();
    }, duration * 1000 + 100);
}

// Background constant heart loops (slower, atmospheric)
let atmosphericHeartsInterval = setInterval(() => {
    // Standard bottom floating hearts
    generateHeart();

    // 35% chance to spawn a heart from corners for cinema effect
    if (Math.random() < 0.35) {
        const cornerX = Math.random() < 0.5 ? Math.random() * 80 : window.innerWidth - Math.random() * 80;
        const cornerY = Math.random() * window.innerHeight * 0.6 + window.innerHeight * 0.3;
        generateHeart({ x: cornerX, y: cornerY, sizeScale: 0.8 });
    }
}, 2400);

// Interactive Heart Click FX
document.addEventListener('click', (e) => {
    // Exclude click triggers on interactive buttons
    if (e.target.closest('.btn') || e.target.closest('.music-btn')) return;

    // Generate click bursts
    const numHearts = Math.floor(Math.random() * 3) + 3;
    for (let i = 0; i < numHearts; i++) {
        generateHeart({
            x: e.clientX,
            y: e.clientY,
            isClickBurst: true,
            container: cinematicHeartsContainer,
            sizeScale: 1.1
        });
    }
});


/* ==========================================================================
   SLIDE 1 NAME TYPEWRITER REVEAL
   ========================================================================== */
function runSlide1NameAnimation() {
    const nameText = "Kevin Giri Paramarta";
    const nameContainer = document.getElementById('openingName');
    nameContainer.innerHTML = '';

    // Wrap each letter in a separate span for beautiful gradients and glows
    for (let i = 0; i < nameText.length; i++) {
        const span = document.createElement('span');
        if (nameText[i] === ' ') {
            span.classList.add('letter', 'space');
            span.innerHTML = '&nbsp;';
        } else {
            span.classList.add('letter');
            span.innerText = nameText[i];
        }
        nameContainer.appendChild(span);
    }

    // Add glowing cursor
    const cursor = document.createElement('span');
    cursor.classList.add('title-cursor');
    nameContainer.appendChild(cursor);

    const letters = nameContainer.querySelectorAll('span.letter');
    let index = 0;

    function typeNextLetter() {
        if (index < letters.length) {
            letters[index].classList.add('typed');
            // Slow, deliberate, and highly romantic typewriter pacing
            const randomTypingDelay = 120 + Math.random() * 100;
            index++;
            setTimeout(typeNextLetter, randomTypingDelay);
        } else {
            // Typing complete: pause, then transition elements
            setTimeout(() => {
                cursor.classList.add('fade-out');
                setTimeout(() => cursor.remove(), 1500);

                // Cinematic sparkle burst around title
                triggerTitleSparkles();

                // Show heartbeat & Next button
                document.getElementById('openingHeartContainer').classList.add('show-heart');
                document.getElementById('openingNextBtn').classList.add('show-btn');
            }, 1000);
        }
    }

    // Start typing after initial cinematic fade-in of pre-title completes
    setTimeout(typeNextLetter, 1800);
}

// Sparkle Burst FX around name title
function triggerTitleSparkles() {
    const nameRect = document.getElementById('openingName').getBoundingClientRect();
    const centerX = nameRect.left + nameRect.width / 2;
    const centerY = nameRect.top + nameRect.height / 2;

    // Spawn a quick wave of 15 high-speed sparkling hearts
    for (let i = 0; i < 15; i++) {
        generateHeart({
            x: centerX + (Math.random() * 200 - 100),
            y: centerY + (Math.random() * 60 - 30),
            isClickBurst: true,
            container: cinematicHeartsContainer,
            sizeScale: 0.95
        });
    }
}


/* ==========================================================================
   SLIDE 2 TYPEWRITER LOVE LETTER
   ========================================================================== */
const typewriterTextElement = document.getElementById('typewriterText');
const loveLetterText =
    `Happy birthday, sayangku. 🤍

Terima kasih telah menjadi manusia favoritku, rumah yang selalu ingin aku tuju, dan alasan yang membuatku tetap bersemangat menjalani hidup hingga detik ini. Di hari spesialmu ini, aku ingin mengucapkan terima kasih untuk begitu banyak hal yang mungkin selama ini tidak selalu sempat aku ungkapkan.

Aku ingin meminta maaf untuk semua kesalahan, kekurangan, dan luka yang pernah aku sebabkan. Aku tahu perjalanan kita tidak selalu mudah. Ada hari-hari ketika semuanya terasa berat, ketika kesalahpahaman datang silih berganti, ketika keadaan memaksa kita untuk bertahan lebih kuat daripada yang kita kira. Namun di tengah semua itu, kamu tetap memilih untuk tinggal. Kamu tetap memilih untuk memperjuangkan kita, bahkan ketika mungkin di lubuk hati terdalam pernah terlintas rasa lelah, ingin menyerah, atau ingin mengakhiri semuanya. Untuk itu, aku sungguh berterima kasih.

Terima kasih sudah bertahan bersamaku melewati begitu banyak badai. Terima kasih karena tidak pergi ketika keadaan sedang tidak baik-baik saja. Terima kasih karena tetap menggenggam tanganku meskipun jalan yang kita lalui tidak selalu mulus. Aku tahu tidak semua orang mampu melakukan itu, dan aku tidak pernah menganggap pengorbananmu sebagai sesuatu yang biasa.

Aku ingin kamu tahu bahwa apa pun yang akan kita hadapi ke depannya, kamu tidak akan pernah menjalaninya sendirian. Kamu punya aku, dan aku punya kamu. Ketika kamu lelah, aku ingin menjadi tempatmu bersandar. Ketika kamu ragu, aku ingin menjadi orang yang mengingatkanmu betapa hebatnya dirimu. Ketika hidup terasa terlalu berat, aku ingin menjadi seseorang yang tetap tinggal dan berjalan di sampingmu.

Aku akan selalu mendukung setiap langkahmu, setiap mimpi yang ingin kamu capai, dan setiap perjuangan yang sedang kamu jalani. Aku akan selalu mendoakanmu, bukan hanya agar kamu berhasil meraih apa yang kamu inginkan, tetapi juga agar hatimu selalu dikuatkan, dijaga, dan dipenuhi kebahagiaan yang layak kamu dapatkan.

Jangan sampai kita menyerah, ya. Aku percaya bahwa selama masih ada kasih yang besar di antara kita, selama masih ada kemauan untuk saling memahami, saling mengerti, saling memaafkan, dan saling memperlakukan satu sama lain dengan penuh kelembutan, maka kita akan selalu menemukan jalan pulang satu sama lain.

Aku percaya cinta bukan tentang siapa yang paling sempurna, tetapi tentang dua orang yang terus memilih satu sama lain, bahkan setelah melihat kekurangan, luka, dan segala ketidaksempurnaan yang ada. Dan sampai hari ini, aku masih memilih kamu. Aku masih ingin belajar mencintaimu dengan lebih baik setiap harinya.

Selamat bertambah usia, cintaku. Semoga tahun ini membawa lebih banyak kebahagiaan, kesehatan, rezeki, ketenangan, dan kesempatan-kesempatan baik untukmu. Semoga segala doa yang selama ini kamu simpan diam-diam dapat menemukan jalannya untuk menjadi nyata.

Terima kasih karena masih ada. Terima kasih karena masih bertahan. Terima kasih karena telah menjadi bagian paling berharga dalam hidupku.

Aku mencintaimu, hari ini, besok, dan selama kita masih terus memilih untuk saling menggenggam. 🤍`;

let letterTypingTimer = null;

function runSlide2LoveLetterTypewriter() {
    // Reset previous typewriter intervals
    if (letterTypingTimer) clearInterval(letterTypingTimer);
    typewriterTextElement.innerHTML = '';

    let index = 0;
    const letterCursor = document.createElement('span');
    letterCursor.classList.add('letter-cursor');

    // Type loop
    letterTypingTimer = setInterval(() => {
        if (index < loveLetterText.length) {
            const char = loveLetterText.charAt(index);

            if (char === '\n') {
                typewriterTextElement.innerHTML += '<br>';
            } else {
                typewriterTextElement.innerHTML += char;
            }

            // Keep cursor at the end
            typewriterTextElement.appendChild(letterCursor);
            index++;
        } else {
            clearInterval(letterTypingTimer);
            // Blink cursor forever on finish
        }
    }, 45); // Soft, emotional pacing
}


/* ==========================================================================
   SLIDE 5 CREDIT SCENE ENGINE & SIGNATURE
   ========================================================================== */
let creditTimers = [];
let slide5HeartBurstInterval = null;

function runSlide5EndingSequence() {
    // Clear any previous credit state
    creditTimers.forEach(t => clearTimeout(t));
    creditTimers = [];
    if (slide5HeartBurstInterval) clearInterval(slide5HeartBurstInterval);

    const madeEl = document.getElementById('creditMade');
    const byEl = document.getElementById('creditBy');
    const nameEl = document.getElementById('creditName');
    const creditsZone = document.getElementById('creditsZone');

    madeEl.classList.remove('visible');
    byEl.classList.remove('visible');
    nameEl.innerHTML = '';
    creditsZone.classList.remove('backlight');

    // 1. Trigger Initial Heart Burst Explode
    setTimeout(() => {
        triggerEndingHeartExplosion();
    }, 400);

    // Loop Explosions for Slide 5 Celebration
    slide5HeartBurstInterval = setInterval(triggerEndingHeartExplosion, 5000);

    // 2. Roll credits: "Made with love"
    creditTimers.push(setTimeout(() => {
        madeEl.classList.add('visible');
    }, 5500));

    // 3. Roll credits: "by"
    creditTimers.push(setTimeout(() => {
        byEl.classList.add('visible');
    }, 7000));

    // 4. Roll credits: Cursive Signature Typewriter (Pungki Oktavianingsih 🤍)
    creditTimers.push(setTimeout(() => {
        creditsZone.classList.add('backlight');
        typeCursiveSignature();
    }, 8500));
}

function typeCursiveSignature() {
    const signatureText = "Pungki Oktavianingsih 🤍";
    const nameEl = document.getElementById('creditName');
    nameEl.innerHTML = '';

    // Build letters
    for (let i = 0; i < signatureText.length; i++) {
        const span = document.createElement('span');
        if (signatureText[i] === ' ') {
            span.classList.add('letter', 'space');
            span.innerHTML = '&nbsp;';
        } else {
            span.classList.add('letter');
            span.innerText = signatureText[i];
        }
        nameEl.appendChild(span);
    }

    const signatureLetters = nameEl.querySelectorAll('.letter');
    let idx = 0;

    function revealNextSigLetter() {
        if (idx < signatureLetters.length) {
            signatureLetters[idx].classList.add('typed');

            // Spawn micro cinematic heart around letters as they write
            if (idx % 3 === 0) {
                const rect = signatureLetters[idx].getBoundingClientRect();
                generateHeart({
                    x: rect.left + window.scrollX,
                    y: rect.top + window.scrollY,
                    isClickBurst: true,
                    container: cinematicHeartsContainer,
                    sizeScale: 0.65
                });
            }

            idx++;
            setTimeout(revealNextSigLetter, 120 + Math.random() * 80);
        } else {
            // Signature complete: trigger Cinematic Ending Phase!
            // Wait 5 seconds after complete signature then fade into blackout
            creditTimers.push(setTimeout(() => {
                activateEndingCinematicBlackout();
            }, 5500));
        }
    }

    revealNextSigLetter();
}

function triggerEndingHeartExplosion() {
    const burstZone = document.getElementById('heartBurstZone');
    const rect = burstZone.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height * 0.45;

    const burstCount = 28;
    for (let i = 0; i < burstCount; i++) {
        generateHeart({
            x: rect.left + centerX + (Math.random() * 60 - 30),
            y: rect.top + centerY + (Math.random() * 40 - 20),
            isClickBurst: true,
            container: cinematicHeartsContainer,
            sizeScale: 1.2
        });
    }
}


/* ==========================================================================
   🌙 THE ENDING CINEMATIC PHASE (ULTIMATE EMOTIONAL IMPACT)
   ========================================================================== */
function activateEndingCinematicBlackout() {
    console.log("Triggering Ending Cinematic blackout sequences.");

    // Stop any Slide 5 intervals
    if (slide5HeartBurstInterval) clearInterval(slide5HeartBurstInterval);

    // 1. Slow music fade-out (fade over 8 seconds)
    audio.fadeVolume(0.0001, 8.0);

    // 2. Slow dimming blackout screen
    const blackout = document.getElementById('cinematicBlackout');
    blackout.classList.add('active');

    // 3. Complete elements fade out after blackout takes screen
    setTimeout(() => {
        audio.stop(); // Complete cut audio
        document.getElementById('musicBtn').classList.add('paused');
    }, 8500);

    // 4. Leave "Forever grateful for you 🤍" for several seconds
    setTimeout(() => {
        blackout.classList.add('darken-more');

        // 5. Final full dark fade away
        setTimeout(() => {
            console.log("Cinematic love story completed.");
        }, 3500);
    }, 11500);
}


/* ==========================================================================
   SLIDE NAVIGATION & INTERACTIVE SYSTEM
   ========================================================================== */
function changeSlide(slideId) {
    const currentActiveSlide = document.querySelector('.slide.active');
    const targetSlide = document.getElementById(slideId);

    if (!targetSlide || currentActiveSlide === targetSlide) return;

    // Trigger smooth transition by modifying state classes
    currentActiveSlide.classList.remove('active');

    setTimeout(() => {
        targetSlide.classList.add('active');

        // Handle side-effects of individual slide updates
        handleSlideActivation(slideId);
    }, 450); // Matches cinematic scale down blur
}

function handleSlideActivation(slideId) {
    // Reset or trigger typewriter sequences
    if (slideId === 'slide2') {
        runSlide2LoveLetterTypewriter();
    } else {
        if (letterTypingTimer) clearInterval(letterTypingTimer);
    }

    // Diary paragraph reveals sequentially on Slide 4
    if (slideId === 'slide4') {
        const paragraphs = document.querySelectorAll('.diary-p');
        paragraphs.forEach(p => p.classList.remove('visible'));

        paragraphs.forEach((p, index) => {
            setTimeout(() => {
                p.classList.add('visible');
            }, index * 2000 + 400); // 2s delays between sections
        });
    }

    // Final slide execution
    if (slideId === 'slide5') {
        runSlide5EndingSequence();
    } else {
        // Reset timers and loops
        creditTimers.forEach(t => clearTimeout(t));
        creditTimers = [];
        if (slide5HeartBurstInterval) clearInterval(slide5HeartBurstInterval);

        // Reset blackout overlays
        const blackout = document.getElementById('cinematicBlackout');
        blackout.classList.remove('active');
        blackout.classList.remove('darken-more');

        // Restore audio to premium sound volume
        if (audio.isPlaying) {
            audio.fadeVolume(0.14, 2.0);
        }
    }
}

// Bind click events on buttons
document.querySelectorAll('.btn-next, .btn-back').forEach(btn => {
    btn.addEventListener('click', () => {
        const nextTarget = btn.getAttribute('data-next');
        const prevTarget = btn.getAttribute('data-prev');

        if (nextTarget) changeSlide(nextTarget);
        if (prevTarget) changeSlide(prevTarget);
    });
});


/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
window.addEventListener('DOMContentLoaded', () => {
    // 1. Kick off Slide 1's cinematic letters typewriter
    runSlide1NameAnimation();
});

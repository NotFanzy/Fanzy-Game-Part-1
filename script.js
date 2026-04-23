// --- SYSTEM SETTINGS & PREFERENCES ---
let sysSound = true;
let sysVibrate = true;

// Haptic Feedback Wrapper
function vibrate(ms) {
    if (sysVibrate && navigator.vibrate) navigator.vibrate(ms);
}

// Audio Context Synthesizer (No external assets needed)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playFx(type) {
    if (!sysSound || audioCtx.state === 'suspended') { audioCtx.resume(); }
    if (!sysSound) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    
    const now = audioCtx.currentTime;
    if (type === 'click') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
        gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'jump') {
        osc.type = 'square'; osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'coin') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(900, now);
        osc.frequency.setValueAtTime(1200, now + 0.05);
        gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now); osc.stop(now + 0.3);
    } else if (type === 'crash') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(10, now + 0.3);
        gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now); osc.stop(now + 0.3);
    } else if (type === 'win') {
        osc.type = 'triangle'; osc.frequency.setValueAtTime(400, now);
        osc.frequency.setValueAtTime(600, now + 0.1); osc.frequency.setValueAtTime(800, now + 0.2);
        gain.gain.setValueAtTime(0.2, now); gain.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start(now); osc.stop(now + 0.5);
    }
}

// Particle System
function spawnParticles(x, y, color = '#00ffff') {
    const container = document.getElementById('particle-container');
    for(let i=0; i<10; i++) {
        let p = document.createElement('div');
        p.className = 'particle';
        let size = Math.random() * 6 + 2;
        p.style.width = size + 'px'; p.style.height = size + 'px';
        p.style.background = color;
        p.style.left = x + 'px'; p.style.top = y + 'px';
        container.appendChild(p);
        
        let angle = Math.random() * Math.PI * 2;
        let speed = Math.random() * 50 + 20;
        let dx = Math.cos(angle) * speed; let dy = Math.sin(angle) * speed;
        
        p.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: `translate(${dx}px, ${dy}px) scale(0)`, opacity: 0 }
        ], { duration: 600, easing: 'cubic-bezier(0, .9, .57, 1)' }).onfinish = () => p.remove();
    }
}

// Global UI Events
document.addEventListener('click', (e) => {
    if(e.target.tagName === 'BUTTON' || e.target.closest('.game-card') || e.target.closest('.puzzle-tile')) {
        playFx('click');
        spawnParticles(e.clientX, e.clientY);
    }
});

// App Initialization
window.onload = () => {
    setTimeout(() => {
        document.getElementById('splash-screen').style.opacity = '0';
        setTimeout(() => {
            document.getElementById('splash-screen').style.display = 'none';
            document.getElementById('lobby-screen').classList.add('active');
        }, 500);
    }, 2000);
};

// Navigation
function startGame(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(`${id}-screen`).classList.add('active');
    if(id==='puzzle') initPuzzle();
    if(id==='runner') resetRunnerUI();
    if(id==='memory') initMemory();
}
function backToLobby() {
    isRunnerPlaying = false; // Stop runner loop
    clearInterval(puzzleTimer);
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('lobby-screen').classList.add('active');
}

// Settings
function openSettings() { document.getElementById('settings-modal').classList.add('active'); }
function closeSettings() { document.getElementById('settings-modal').classList.remove('active'); }
function toggleSetting(type) {
    if(type === 'sound') sysSound = document.getElementById('toggle-sound').checked;
    if(type === 'vibrate') sysVibrate = document.getElementById('toggle-vibe').checked;
}
function closeModal() { document.getElementById('victory-modal').classList.remove('active'); }
function showVictory(msg) {
    playFx('win'); vibrate([100, 50, 100, 50, 200]);
    document.getElementById('victory-stats').innerHTML = msg;
    document.getElementById('victory-modal').classList.add('active');
}

// --- GAME 1: PUZZLE LOGIC ---
let pzBoard=[], pzSize=4, pzEmpty={r:3,c:3}, pzMoves=0, pzTime=0, puzzleTimer, pzPlaying=false;
function initPuzzle() {
    pzSize = parseInt(document.getElementById('puzzle-size').value);
    pzMoves = 0; pzTime = 0; pzPlaying = true;
    clearInterval(puzzleTimer);
    puzzleTimer = setInterval(()=>{ pzTime++; document.getElementById('puzzle-time').innerText = 
        Math.floor(pzTime/60).toString().padStart(2,'0')+":"+(pzTime%60).toString().padStart(2,'0'); }, 1000);
    
    document.getElementById('puzzle-board').style.gridTemplateColumns = `repeat(${pzSize}, 1fr)`;
    pzBoard = []; let count = 1;
    for(let r=0; r<pzSize; r++){
        let row=[];
        for(let c=0; c<pzSize; c++){
            if(r===pzSize-1 && c===pzSize-1){ row.push(0); pzEmpty={r,c}; } else row.push(count++);
        }
        pzBoard.push(row);
    }
    // Shuffle valid
    for(let i=0; i<pzSize*60; i++){
        let moves = [];
        if(pzEmpty.r>0) moves.push({r:pzEmpty.r-1, c:pzEmpty.c});
        if(pzEmpty.r<pzSize-1) moves.push({r:pzEmpty.r+1, c:pzEmpty.c});
        if(pzEmpty.c>0) moves.push({r:pzEmpty.r, c:pzEmpty.c-1});
        if(pzEmpty.c<pzSize-1) moves.push({r:pzEmpty.r, c:pzEmpty.c+1});
        let m = moves[Math.floor(Math.random()*moves.length)];
        pzBoard[pzEmpty.r][pzEmpty.c] = pzBoard[m.r][m.c];
        pzBoard[m.r][m.c] = 0; pzEmpty = m;
    }
    renderPuzzle();
}
function renderPuzzle() {
    const b = document.getElementById('puzzle-board'); b.innerHTML='';
    document.getElementById('puzzle-moves').innerText = pzMoves;
    for(let r=0; r<pzSize; r++){
        for(let c=0; c<pzSize; c++){
            let val = pzBoard[r][c];
            let div = document.createElement('div');
            div.className = 'puzzle-tile' + (val===0?' empty':'');
            div.innerText = val!==0 ? val : '';
            if(val!==0) {
                div.onclick = (e) => {
                    if(!pzPlaying) return;
                    if(Math.abs(pzEmpty.r-r) + Math.abs(pzEmpty.c-c) === 1){
                        pzBoard[pzEmpty.r][pzEmpty.c] = val; pzBoard[r][c] = 0;
                        pzEmpty = {r,c}; pzMoves++; vibrate(15);
                        renderPuzzle(); checkPuzzleWin();
                    }
                }
            }
            b.appendChild(div);
        }
    }
}
function checkPuzzleWin(){
    let count=1, win=true;
    for(let r=0;r<pzSize;r++) for(let c=0;c<pzSize;c++) {
        if(r===pzSize-1 && c===pzSize-1) { if(pzBoard[r][c]!==0) win=false; }
        else if(pzBoard[r][c]!==count++) win=false;
    }
    if(win){ pzPlaying=false; clearInterval(puzzleTimer); showVictory(`Ukuran: ${pzSize}x${pzSize}<br>Selesai dalam ${pzMoves} Langkah`); }
}

// --- GAME 2: NEON RUNNER ---
const cvs = document.getElementById('runner-canvas');
const ctx = cvs.getContext('2d');
let isRunnerPlaying=false, runScore=0, runFrame=0, runSpeed=5, obs=[], bgOffset=0;
const player = { x: 50, y: 200, w: 30, h: 40, dy: 0, duck: false };

function resetRunnerUI(){
    ctx.clearRect(0,0,cvs.width,cvs.height);
    document.getElementById('runner-overlay').style.display = 'block';
    document.getElementById('runner-msg').innerText = "Siap Meluncur?";
}
function startRunner(){
    document.getElementById('runner-overlay').style.display = 'none';
    isRunnerPlaying=true; runScore=0; runSpeed=6; obs=[]; runFrame=0;
    player.y=200; player.dy=0;
    runnerLoop();
}
function handleJump(){
    if(!isRunnerPlaying) return startRunner();
    if(player.y >= 200) { player.dy = -12; playFx('jump'); vibrate(20); }
}
function handleTouch(isDucking){ player.duck = isDucking; if(isDucking) vibrate(10); }

function runnerLoop(){
    if(!isRunnerPlaying) return;
    ctx.clearRect(0,0,cvs.width,cvs.height);
    
    // Draw Parallax Grid
    bgOffset -= (runSpeed * 0.5);
    if(bgOffset <= -40) bgOffset = 0;
    ctx.strokeStyle = "rgba(0, 255, 255, 0.2)"; ctx.lineWidth = 2;
    for(let i=0; i<cvs.width; i+=40) { ctx.beginPath(); ctx.moveTo(i+bgOffset, 240); ctx.lineTo(i-100+bgOffset, cvs.height); ctx.stroke(); }
    
    // Player Physics
    player.dy += 0.7; // Gravity
    player.y += player.dy;
    if(player.y >= 200){ player.y = 200; player.dy = 0; }
    
    let drawH = player.duck ? player.h/2 : player.h;
    let drawY = player.duck ? player.y + player.h/2 : player.y;
    
    // Player Glow
    ctx.shadowBlur = 15; ctx.shadowColor = '#00ffff'; ctx.fillStyle = '#00ffff';
    ctx.fillRect(player.x, drawY, player.w, drawH); ctx.shadowBlur = 0;
    
    // Spawn Obstacle
    if(runFrame % Math.max(40, Math.floor(100 - runSpeed*2)) === 0) {
        let type = Math.random();
        obs.push({ x: cvs.width, y: type > 0.6 ? 150 : 200, w: type > 0.8 ? 50 : 30, h: type > 0.6 ? 20 : 40, isTop: type > 0.6 });
    }
    
    for(let i=0; i<obs.length; i++){
        let o = obs[i]; o.x -= runSpeed;
        ctx.fillStyle = o.isTop ? '#ff00ff' : '#ff3333';
        ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(o.x, o.y, o.w, o.h); ctx.shadowBlur = 0;
        
        // Collision
        if(player.x < o.x+o.w && player.x+player.w > o.x && drawY < o.y+o.h && drawY+drawH > o.y){
            isRunnerPlaying = false; playFx('crash'); vibrate([200, 100, 200]);
            document.getElementById('runner-overlay').style.display='block';
            document.getElementById('runner-msg').innerText = "CRASH! Skor: " + runScore;
            return;
        }
    }
    
    runFrame++;
    if(runFrame%10===0) runScore++;
    if(runFrame%300===0){ runSpeed+=0.5; playFx('coin'); }
    document.getElementById('runner-score').innerText = runScore;
    requestAnimationFrame(runnerLoop);
}

// --- GAME 3: DEEP MEMORY ---
const memEmojis = ['🦈','🐬','🐙','🦑','🦞','🦀','🐡','🐠','🪸','🌊','⚓','🔱'];
let memCards=[], memFlipped=[], memMatch=0, memLock=false, memCombo=0;
function initMemory(){
    const b = document.getElementById('memory-board'); b.innerHTML='';
    memCards = [...memEmojis, ...memEmojis].sort(()=>Math.random()-0.5);
    memMatch=0; memCombo=0; memFlipped=[]; memLock=false;
    document.getElementById('memory-matches').innerText = '0/12';
    document.getElementById('memory-combo').innerText = '0x';
    
    // Menyesuaikan grid agar pas di layar HP (24 kartu)
    if(window.innerWidth <= 600) { b.style.gridTemplateColumns = 'repeat(4, 1fr)'; } 
    else { b.style.gridTemplateColumns = 'repeat(6, 1fr)'; }

    memCards.forEach(e => {
        let card = document.createElement('div');
        card.className = 'memory-card'; card.dataset.val = e;
        card.innerHTML = `<div class="card-face card-front"></div><div class="card-face card-back">${e}</div>`;
        card.onclick = () => {
            if(memLock || card.classList.contains('flipped')) return;
            card.classList.add('flipped'); memFlipped.push(card);
            if(memFlipped.length === 2) checkMemMatch();
        };
        b.appendChild(card);
    });
}
function checkMemMatch(){
    memLock = true;
    let [c1, c2] = memFlipped;
    if(c1.dataset.val === c2.dataset.val){
        setTimeout(()=>{
            c1.querySelector('.card-back').classList.add('matched');
            c2.querySelector('.card-back').classList.add('matched');
            memMatch++; memCombo++; playFx('coin'); vibrate(30);
            document.getElementById('memory-matches').innerText = `${memMatch}/12`;
            document.getElementById('memory-combo').innerText = `${memCombo}x`;
            memFlipped=[]; memLock=false;
            if(memMatch===12) showVictory(`Memory Clear!<br>Max Combo: ${memCombo}x`);
        }, 400);
    } else {
        memCombo=0; document.getElementById('memory-combo').innerText = `0x`;
        setTimeout(()=>{
            vibrate([50, 50]);
            c1.classList.remove('flipped'); c2.classList.remove('flipped');
            memFlipped=[]; memLock=false;
        }, 800);
    }
}
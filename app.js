// ==========================================
// ETHICS COURT — Game Engine
// ==========================================
const $=id=>document.getElementById(id);
const screens={};
const CASE_TIME=90;

let state={score:0,ethics:0,caseIdx:0,bestCount:0,playing:false};
let timer=CASE_TIME,timerInterval=null;

// --- BG PARTICLES ---
let bgCanvas,bgCtx,bgParticles=[];
function initBg(){
    bgCanvas=$('bg-canvas');bgCtx=bgCanvas.getContext('2d');resizeBg();
    bgParticles=[];
    for(let i=0;i<50;i++){
        bgParticles.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,
            r:Math.random()*1.5+0.5,dx:(Math.random()-0.5)*0.3,dy:(Math.random()-0.5)*0.3,
            a:Math.random()*0.3+0.1});
    }
    animBg();
}
function resizeBg(){bgCanvas.width=innerWidth;bgCanvas.height=innerHeight;}
function animBg(){
    bgCtx.clearRect(0,0,bgCanvas.width,bgCanvas.height);
    bgParticles.forEach(p=>{
        p.x+=p.dx;p.y+=p.dy;
        if(p.x<0)p.x=bgCanvas.width;if(p.x>bgCanvas.width)p.x=0;
        if(p.y<0)p.y=bgCanvas.height;if(p.y>bgCanvas.height)p.y=0;
        bgCtx.fillStyle=`rgba(245,166,35,${p.a})`;
        bgCtx.beginPath();bgCtx.arc(p.x,p.y,p.r,0,Math.PI*2);bgCtx.fill();
    });
    requestAnimationFrame(animBg);
}

// --- SCREENS ---
function cacheDom(){
    screens.welcome=$('welcome-screen');
    screens.game=$('game-screen');
    screens.result=$('result-screen');
}
function switchScreen(id){
    Object.values(screens).forEach(s=>s.classList.remove('active'));
    screens[id].classList.add('active');
}

// --- TIMER ---
function startTimer(){
    clearInterval(timerInterval);timer=CASE_TIME;updateTimer();
    timerInterval=setInterval(()=>{
        timer--;updateTimer();
        if(timer<=0){clearInterval(timerInterval);autoSelect();}
    },1000);
}
function updateTimer(){
    const el=$('hud-timer'),bar=$('timer-bar');
    el.textContent=timer;
    bar.style.width=(timer/CASE_TIME*100)+'%';
    el.classList.remove('warning','danger');
    bar.classList.remove('warning','danger');
    if(timer<=15){el.classList.add('danger');bar.classList.add('danger');}
    else if(timer<=30){el.classList.add('warning');bar.classList.add('warning');}
}
function autoSelect(){
    // Time up — auto-pick worst choice
    const c=CASES[state.caseIdx];
    const worst=c.choices.find(ch=>ch.verdict==='bad')||c.choices[c.choices.length-1];
    selectChoice(worst,c.choices.indexOf(worst));
}

// --- GAME ---
function startGame(){
    state={score:0,ethics:0,caseIdx:0,bestCount:0,playing:true};
    $('hud-score').textContent='0';
    $('hud-ethics').textContent='0';
    switchScreen('game');
    loadCase(0);
}

function loadCase(idx){
    state.caseIdx=idx;state.playing=true;
    const c=CASES[idx];
    $('hud-case').textContent=`${idx+1}/${CASES.length}`;
    $('case-tag').textContent=`CASE ${idx+1}`;
    $('case-title').textContent=c.title;
    $('scenario-role').textContent=`👤 บทบาท: ${c.role}`;
    $('scenario-situation').textContent=c.situation;
    $('context-law').querySelector('.context-text').textContent=c.law;
    $('context-career').querySelector('.context-text').textContent=c.career;
    $('verdict-overlay').classList.add('hidden');

    const container=$('choices-container');
    container.innerHTML='';
    const letters=['A','B','C'];
    c.choices.forEach((ch,i)=>{
        const btn=document.createElement('button');
        btn.className='choice-btn';
        btn.innerHTML=`<span class="choice-letter">${letters[i]}</span><span class="choice-text">${ch.text}</span>`;
        btn.addEventListener('click',()=>{if(state.playing)selectChoice(ch,i);});
        container.appendChild(btn);
        btn.style.opacity='0';btn.style.transform='translateX(-20px)';
        setTimeout(()=>{btn.style.transition='all 0.3s ease';btn.style.opacity='1';btn.style.transform='translateX(0)';},i*120);
    });
    startTimer();
}

function selectChoice(choice,idx){
    clearInterval(timerInterval);state.playing=false;
    const c=CASES[state.caseIdx];

    // Highlight choices
    const btns=document.querySelectorAll('.choice-btn');
    btns.forEach((btn,i)=>{
        btn.classList.add('disabled');
        if(i===idx)btn.classList.add('selected');
        const v=c.choices[i].verdict;
        btn.classList.add(v==='best'?'best-choice':v==='ok'?'ok-choice':'bad-choice');
    });

    // Update state
    state.score+=choice.score;
    state.ethics+=choice.ethics;
    if(choice.verdict==='best')state.bestCount++;
    $('hud-score').textContent=state.score;
    $('hud-ethics').textContent=state.ethics;

    // Show verdict after delay
    setTimeout(()=>showVerdict(choice,c),500);
}

function showVerdict(choice,caseData){
    const overlay=$('verdict-overlay');
    const icon=$('verdict-icon');
    const title=$('verdict-title');

    if(choice.verdict==='best'){
        icon.textContent='✅';title.textContent='คำตัดสิน: ทางเลือกดีที่สุด!';
        title.className='best';
    }else if(choice.verdict==='ok'){
        icon.textContent='⚠️';title.textContent='คำตัดสิน: ยอมรับได้ แต่ไม่ดีที่สุด';
        title.className='ok';
    }else{
        icon.textContent='❌';title.textContent='คำตัดสิน: ผิดจริยธรรมและ/หรือกฎหมาย';
        title.className='bad';
    }

    const letters=['A','B','C'];
    const choiceIdx=CASES[state.caseIdx].choices.indexOf(choice);
    $('verdict-choice-label').innerHTML=`คุณเลือก: <strong>${letters[choiceIdx]}. ${choice.text}</strong>`;
    $('verdict-legal').innerHTML=choice.legal;
    $('verdict-career').innerHTML=choice.professional;

    // Ethics score bar
    const fill=$('ethics-score-fill');
    const scoreText=$('ethics-score-text');
    fill.className='ethics-score-fill';
    scoreText.className='ethics-score-text';
    if(choice.verdict==='best'){
        fill.classList.add('best');scoreText.classList.add('best');
        scoreText.textContent=`+${choice.ethics} คะแนนจริยธรรม`;
    }else if(choice.verdict==='ok'){
        fill.classList.add('ok');scoreText.classList.add('ok');
        scoreText.textContent=`+${choice.ethics} คะแนนจริยธรรม`;
    }else{
        fill.classList.add('bad');scoreText.classList.add('bad');
        scoreText.textContent=`${choice.ethics} คะแนนจริยธรรม`;
    }

    const isLast=state.caseIdx>=CASES.length-1;
    $('btn-next-text').textContent=isLast?'📊 ดูผลลัพธ์สรุป':'➡️ คดีถัดไป';
    overlay.classList.remove('hidden');
}

function nextCase(){
    $('verdict-overlay').classList.add('hidden');
    if(state.caseIdx>=CASES.length-1){showResults();}
    else{loadCase(state.caseIdx+1);}
}

function showResults(){
    const total=CASES.length;
    const accuracy=Math.round((state.bestCount/total)*100);
    const maxEthics=total*30;

    $('result-icon').textContent=accuracy>=80?'🏆':accuracy>=50?'⚖️':'📉';
    $('result-title').textContent=accuracy>=80?'ETHICAL EXPERT!':accuracy>=50?'COURT ADJOURNED':'NEEDS REVIEW';
    $('result-title').style.color=accuracy>=80?'var(--green)':accuracy>=50?'var(--gold)':'var(--red)';
    $('result-subtitle').textContent=accuracy>=80?'คุณมีจริยธรรมและความรู้กฎหมายไซเบอร์ระดับผู้เชี่ยวชาญ!':
        accuracy>=50?'การพิจารณาคดีเสร็จสิ้น มาทบทวนจริยธรรมที่ได้เรียนรู้':'ลองศึกษาจริยธรรมและกฎหมายเพิ่มเติม';

    $('final-score').textContent=state.score;
    $('final-ethics').textContent=state.ethics;
    $('final-best').textContent=`${state.bestCount}/${total}`;
    $('final-accuracy').textContent=accuracy+'%';

    let grade,gc,gd;
    if(accuracy>=100){grade='S';gc='s';gd='Ethical Master — ผู้พิพากษาจริยธรรมขั้นสูง';}
    else if(accuracy>=80){grade='A';gc='a';gd='Ethical Expert — ผู้เชี่ยวชาญด้านจริยธรรม';}
    else if(accuracy>=60){grade='B';gc='b';gd='Ethical Professional — นักปฏิบัติที่ดี';}
    else if(accuracy>=40){grade='C';gc='c';gd='Ethical Learner — ยังต้องเรียนรู้เพิ่ม';}
    else{grade='D';gc='d';gd='Ethics Trainee — ต้องทบทวนจริยธรรม';}

    const gl=$('grade-letter');
    gl.textContent=grade;gl.className='grade-letter '+gc;
    $('grade-desc').textContent=gd;
    switchScreen('result');
}

// --- INIT ---
function init(){
    cacheDom();initBg();
    window.addEventListener('resize',resizeBg);
    $('btn-start').onclick=startGame;
    $('btn-restart').onclick=startGame;
    $('btn-home').onclick=()=>switchScreen('welcome');
    $('btn-exit-game').onclick=()=>{clearInterval(timerInterval);state.playing=false;switchScreen('welcome');};
    $('btn-next').onclick=nextCase;
}
init();

// --- DATA MANAGEMENT ---
let trades = JSON.parse(localStorage.getItem('trx_trades')) || [];
const TARGET_TRADES = 10;
let currentScreenshotBase64 = null;

// Set default date
document.getElementById('t-date').valueAsDate = new Date();

// --- NAVIGATION ---
function showSection(id) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    
    document.getElementById(id).classList.add('active');
    event.currentTarget.classList.add('active');

    if(id === 'dashboard') updateDashboard();
    if(id === 'history') renderHistory();
    if(id === 'analytics') updateAnalytics();
}

// --- SCREENSHOT UPLOAD SYSTEM ---
const uploadContainer = document.getElementById('uploadContainer');
const screenshotInput = document.getElementById('screenshotInput');
const previewContainer = document.getElementById('previewContainer');
const previewImage = document.getElementById('previewImage');
const screenshotBase64Input = document.getElementById('screenshotBase64');

// Drag and Drop
uploadContainer.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadContainer.classList.add('dragover');
});

uploadContainer.addEventListener('dragleave', () => {
    uploadContainer.classList.remove('dragover');
});

uploadContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadContainer.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
});

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        handleFile(file);
    }
}

function handleFile(file) {
    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        alert('Please upload a valid image file (JPG, JPEG, PNG, or WEBP)');
        return;
    }

    // Validate file size (2MB max)
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
        alert('File size must be less than 2MB');
        return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = function(e) {
        currentScreenshotBase64 = e.target.result;
        showPreview(currentScreenshotBase64);
    };
    reader.readAsDataURL(file);
}

function showPreview(base64) {
    previewImage.src = base64;
    previewContainer.classList.add('active');
    uploadContainer.style.display = 'none';
    screenshotBase64Input.value = base64;
}

function replaceScreenshot() {
    currentScreenshotBase64 = null;
    previewContainer.classList.remove('active');
    uploadContainer.style.display = 'block';
    screenshotInput.value = '';
    screenshotBase64Input.value = '';
}

function deleteScreenshot() {
    if (confirm('Delete this screenshot?')) {
        currentScreenshotBase64 = null;
        previewContainer.classList.remove('active');
        uploadContainer.style.display = 'block';
        screenshotInput.value = '';
        screenshotBase64Input.value = '';
    }
}

// --- FORM SUBMISSION ---
document.getElementById('tradeForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const trade = {
        id: Date.now(),
        date: document.getElementById('t-date').value,
        pair: document.getElementById('t-pair').value.toUpperCase(),
        num: document.getElementById('t-num').value,
        dir: document.getElementById('t-dir').value,
        checklist: {
            trend: document.getElementById('cl-trend').checked,
            waves: document.getElementById('cl-waves').checked,
            highlow: document.getElementById('cl-highlow').checked,
            retrace: document.getElementById('cl-retrace').checked,
            prevhl: document.getElementById('cl-prevhl').checked,
            fail: document.getElementById('cl-fail').checked,
            trigger: document.getElementById('cl-trigger').checked
        },
        entry: document.getElementById('t-entry').value,
        sl: document.getElementById('t-sl').value,
        tp: document.getElementById('t-tp').value,
        rr: parseFloat(document.getElementById('t-rr').value) || 0,
        result: document.getElementById('t-result').value,
        grade: document.getElementById('t-grade').value,
        emo: document.getElementById('t-emo').value,
        mistake: document.getElementById('t-mistake').value || 'None',
        learning: document.getElementById('t-learning').value,
        screenshot: currentScreenshotBase64
    };

    try {
        trades.unshift(trade);
        localStorage.setItem('trx_trades', JSON.stringify(trades));
        
        alert('Trade Logged Successfully!');
        this.reset();
        document.getElementById('t-date').valueAsDate = new Date();
        currentScreenshotBase64 = null;
        previewContainer.classList.remove('active');
        uploadContainer.style.display = 'block';
        showSection('dashboard');
    } catch (error) {
        alert('Storage quota exceeded. Try deleting old trades or using a smaller screenshot.');
        console.error(error);
    }
});

// --- VALIDATION TRACKER ---
function updateValidation() {
    const count = Math.min(trades.length, TARGET_TRADES);
    const pct = (count / TARGET_TRADES) * 100;
    
    document.getElementById('val-count').innerText = `${count}/${TARGET_TRADES}`;
    document.getElementById('val-progress').style.width = `${pct}%`;
    
    const badge = document.getElementById('val-badge');
    const text = document.getElementById('val-text');
    
    if(count >= TARGET_TRADES) {
        badge.style.display = 'inline-block';
        text.innerText = "Ready for Live";
        text.style.color = "var(--success)";
    } else {
        badge.style.display = 'none';
        text.innerText = "NO REAL MONEY YET";
        text.style.color = "var(--accent-orange)";
    }
}

// --- DASHBOARD STATS ---
function updateDashboard() {
    updateValidation();
    const total = trades.length;
    if(total === 0) return;

    const wins = trades.filter(t => t.result === 'Win').length;
    const winRate = Math.round((wins/total)*100);
    
    const totalRR = trades.reduce((acc, t) => {
        return t.result === 'Win' ? acc + t.rr : (t.result === 'Loss' ? acc - 1 : acc);
    }, 0);

    // Streak
    let streak = 0;
    let streakType = '';
    if(total > 0) {
        streakType = trades[0].result;
        for(let t of trades) {
            if(t.result === streakType) streak++;
            else break;
        }
    }

    // Best Grade Logic
    const grades = ['A+', 'A', 'B', 'F'];
    let bestG = '-';
    for(let g of grades) {
        if(trades.some(t => t.grade === g)) { bestG = g; break; }
    }

    // Common Mistake
    const mistakes = trades.map(t => t.mistake).filter(m => m !== 'None');
    const counts = {};
    mistakes.forEach(m => counts[m] = (counts[m] || 0) + 1);
    const commonMistake = Object.keys(counts).sort((a,b) => counts[b] - counts[a])[0] || '-';

    // DOM Updates
    document.getElementById('d-total').innerText = total;
    document.getElementById('d-winrate').innerText = winRate + '%';
    document.getElementById('d-totalrr').innerText = totalRR.toFixed(1) + 'R';
    document.getElementById('d-streak').innerText = streak > 0 ? `${streak} ${streakType}s` : '-';
    document.getElementById('d-bestgrade').innerText = bestG;
    document.getElementById('d-avgrr').innerText = (totalRR/total).toFixed(2) + 'R';
    document.getElementById('d-mistake').innerText = commonMistake;

    // Best Pair Calculation
    const pairStats = {};
    trades.forEach(t => {
        if(!pairStats[t.pair]) pairStats[t.pair] = 0;
        pairStats[t.pair] += (t.result === 'Win' ? t.rr : (t.result === 'Loss' ? -1 : 0));
    });
    let bestP = '-';
    let maxVal = -Infinity;
    for(const [p, v] of Object.entries(pairStats)) {
        if(v > maxVal) { maxVal = v; bestP = p; }
    }
    document.getElementById('d-bestpair').innerText = bestP;

    renderDashChart();
}

// --- CHARTS ---
let dashChartInst, wlChartInst, growthChartInst, pairChartInst, emoChartInst, monthChartInst;

function renderDashChart() {
    const ctx = document.getElementById('dashChart').getContext('2d');
    const recent = trades.slice(0, 10).reverse();
    if(dashChartInst) dashChartInst.destroy();
    
    dashChartInst = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: recent.map(t => t.date.slice(5)),
            datasets: [{
                label: 'RR',
                data: recent.map(t => t.result === 'Win' ? t.rr : (t.result === 'Loss' ? -1 : 0)),
                backgroundColor: t => t.parsed.y >= 0 ? '#10b981' : '#ef4444',
                borderRadius: 4
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: {display:false} }, scales: { y: { grid: {color:'#2d333b'} }, x: { grid: {display:false} } } }
    });
}

function updateAnalytics() {
    if(trades.length === 0) return;

    // Win/Loss Pie
    const w = trades.filter(t=>t.result==='Win').length;
    const l = trades.filter(t=>t.result==='Loss').length;
    const b = trades.filter(t=>t.result==='BE').length;
    
    if(wlChartInst) wlChartInst.destroy();
    wlChartInst = new Chart(document.getElementById('wlChart'), {
        type: 'doughnut',
        data: { labels:['Win','Loss','BE'], datasets:[{data:[w,l,b], backgroundColor:['#10b981','#ef4444','#94a3b8'], borderWidth:0}] },
        options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'bottom', labels:{color:'#e2e8f0'}}} }
    });

    // Growth Chart
    const sorted = [...trades].sort((a,b) => a.date.localeCompare(b.date));
    let cum = 0;
    const growthData = sorted.map(t => {
        cum += (t.result === 'Win' ? t.rr : (t.result === 'Loss' ? -1 : 0));
        return cum;
    });

    if(growthChartInst) growthChartInst.destroy();
    growthChartInst = new Chart(document.getElementById('growthChart'), {
        type: 'line',
        data: { labels: sorted.map(t=>t.date), datasets:[{label:'Cumulative RR', data:growthData, borderColor:'#f97316', tension:0.4, fill:true, backgroundColor:'rgba(249,115,22,0.1)'}] },
        options: { responsive:true, maintainAspectRatio:false, scales:{x:{display:false}, y:{grid:{color:'#2d333b'}}} }
    });

    // Pair Performance
    const pStats = {};
    trades.forEach(t => {
        if(!pStats[t.pair]) pStats[t.pair] = 0;
        pStats[t.pair] += (t.result === 'Win' ? t.rr : (t.result === 'Loss' ? -1 : 0));
    });
    if(pairChartInst) pairChartInst.destroy();
    pairChartInst = new Chart(document.getElementById('pairChart'), {
        type: 'bar',
        data: { labels:Object.keys(pStats), datasets:[{label:'Total RR', data:Object.values(pStats), backgroundColor:'#3b82f6', borderRadius:4}] },
        options: { responsive:true, maintainAspectRatio:false, scales:{y:{grid:{color:'#2d333b'}}} }
    });

    // Emotion vs Result
    const eMap = {};
    trades.forEach(t => {
        if(!eMap[t.emo]) eMap[t.emo] = {w:0, l:0};
        if(t.result === 'Win') eMap[t.emo].w++;
        else if(t.result === 'Loss') eMap[t.emo].l++;
    });
    if(emoChartInst) emoChartInst.destroy();
    emoChartInst = new Chart(document.getElementById('emoChart'), {
        type: 'bar',
        data: { 
            labels:Object.keys(eMap), 
            datasets: [
                {label:'Wins', data:Object.values(eMap).map(x=>x.w), backgroundColor:'#10b981'},
                {label:'Losses', data:Object.values(eMap).map(x=>x.l), backgroundColor:'#ef4444'}
            ] 
        },
        options: { responsive:true, maintainAspectRatio:false, scales:{x:{grid:{display:false}}, y:{grid:{color:'#2d333b'}}} }
    });

    // Monthly Chart
    const mStats = {};
    trades.forEach(t => {
        const m = t.date.slice(0,7);
        if(!mStats[m]) mStats[m] = 0;
        mStats[m] += (t.result === 'Win' ? t.rr : (t.result === 'Loss' ? -1 : 0));
    });
    if(monthChartInst) monthChartInst.destroy();
    monthChartInst = new Chart(document.getElementById('monthChart'), {
        type: 'line',
        data: { labels:Object.keys(mStats), datasets:[{label:'Monthly RR', data:Object.values(mStats), borderColor:'#3b82f6', tension:0.3}] },
        options: { responsive:true, maintainAspectRatio:false, scales:{y:{grid:{color:'#2d333b'}}} }
    });
}

// --- HISTORY TABLE ---
function renderHistory() {
    const tbody = document.getElementById('historyBody');
    tbody.innerHTML = '';
    
    // Populate Filters
    const pairs = [...new Set(trades.map(t=>t.pair))];
    const pSelect = document.getElementById('filterPair');
    if(pSelect.options.length <= 1) {
        pairs.forEach(p => pSelect.innerHTML += `<option value="${p}">${p}</option>`);
    }

    const search = document.getElementById('searchInput').value.toLowerCase();
    const fPair = document.getElementById('filterPair').value;
    const fRes = document.getElementById('filterResult').value;
    const fGrade = document.getElementById('filterGrade').value;

    const filtered = trades.filter(t => {
        const matchSearch = t.pair.toLowerCase().includes(search) || t.learning.toLowerCase().includes(search);
        const matchPair = fPair === 'all' || t.pair === fPair;
        const matchRes = fRes === 'all' || t.result === fRes;
        const matchGrade = fGrade === 'all' || t.grade === fGrade;
        return matchSearch && matchPair && matchRes && matchGrade;
    });

    filtered.forEach(t => {
        const badgeClass = t.result === 'Win' ? 'badge-win' : t.result === 'Loss' ? 'badge-loss' : 'badge-be';
        const hasScreenshot = t.screenshot ? '<i class="fa-solid fa-image has-screenshot"></i>' : '<span style="color:var(--text-muted); font-size:0.75rem">None</span>';
        const row = `
            <tr>
                <td>${t.date}</td>
                <td>${t.pair}</td>
                <td>${t.dir}</td>
                <td class="${t.grade === 'A+' ? 'grade-a-plus' : ''}">${t.grade}</td>
                <td style="color:${t.rr>=0?'#10b981':'#ef4444'}">${t.rr}R</td>
                <td><span class="badge ${badgeClass}">${t.result}</span></td>
                <td>${hasScreenshot}</td>
                <td>
                    <button class="action-btn" onclick="viewTrade(${t.id})"><i class="fa-solid fa-eye"></i></button>
                    <button class="action-btn del-btn" onclick="deleteTrade(${t.id})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function deleteTrade(id) {
    if(confirm('Delete this trade?')) {
        trades = trades.filter(t => t.id !== id);
        localStorage.setItem('trx_trades', JSON.stringify(trades));
        renderHistory();
        updateDashboard();
    }
}

// --- MODAL FUNCTIONS ---
function viewTrade(id) {
    const t = trades.find(x => x.id === id);
    if(!t) return;

    document.getElementById('modalTitle').innerHTML = `${t.pair} - ${t.dir} <span class="badge ${t.result === 'Win' ? 'badge-win' : t.result === 'Loss' ? 'badge-loss' : 'badge-be'}">${t.result}</span>`;
    
    let checklistHtml = '';
    for(const [key, value] of Object.entries(t.checklist)) {
        const icon = value ? '<i class="fa-solid fa-check" style="color:var(--success)"></i>' : '<i class="fa-solid fa-xmark" style="color:var(--danger)"></i>';
        checklistHtml += `<div style="padding:6px 0; border-bottom:1px solid var(--border)">${icon} ${key.replace(/([A-Z])/g, ' $1').trim()}</div>`;
    }

    document.getElementById('modalBody').innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:20px">
            <div><strong style="color:var(--text-muted)">Date:</strong> ${t.date}</div>
            <div><strong style="color:var(--text-muted)">Trade #:</strong> ${t.num || 'N/A'}</div>
            <div><strong style="color:var(--text-muted)">Entry:</strong> ${t.entry || 'N/A'}</div>
            <div><strong style="color:var(--text-muted)">SL:</strong> ${t.sl || 'N/A'}</div>
            <div><strong style="color:var(--text-muted)">TP:</strong> ${t.tp || 'N/A'}</div>
            <div><strong style="color:var(--text-muted)">RR:</strong> <span style="color:${t.rr>=0?'var(--success)':'var(--danger)'}">${t.rr}R</span></div>
            <div><strong style="color:var(--text-muted)">Grade:</strong> <span class="${t.grade === 'A+' ? 'grade-a-plus' : ''}">${t.grade}</span></div>
            <div><strong style="color:var(--text-muted)">Emotion:</strong> ${t.emo}</div>
        </div>
        
        <div style="margin-bottom:20px">
            <h3 style="color:var(--text-muted); font-size:0.9rem; margin-bottom:10px">Strategy Checklist</h3>
            ${checklistHtml}
        </div>

        <div style="margin-bottom:20px">
            <h3 style="color:var(--text-muted); font-size:0.9rem; margin-bottom:10px">Mistake</h3>
            <p style="color:${t.mistake !== 'None' ? 'var(--danger)' : 'var(--success)'}">${t.mistake}</p>
        </div>

        <div>
            <h3 style="color:var(--text-muted); font-size:0.9rem; margin-bottom:10px">Learning</h3>
            <p style="background:var(--bg-input); padding:12px; border-radius:6px">${t.learning || 'No notes'}</p>
        </div>
    `;

    // Show screenshot if exists
    const screenshotDiv = document.getElementById('modalScreenshot');
    const screenshotImg = document.getElementById('modalScreenshotImg');
    if(t.screenshot) {
        screenshotImg.src = t.screenshot;
        screenshotDiv.style.display = 'block';
    } else {
        screenshotDiv.style.display = 'none';
    }

    document.getElementById('tradeModal').classList.add('active');
}

function closeModal() {
    document.getElementById('tradeModal').classList.remove('active');
}

// Close modal on outside click
document.getElementById('tradeModal').addEventListener('click', function(e) {
    if(e.target === this) {
        closeModal();
    }
});

// Init
updateDashboard();
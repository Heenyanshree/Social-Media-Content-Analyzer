document.addEventListener('DOMContentLoaded', () => {
  const cfg = window.APP_CONFIG || { maxUploadMB: 10, allowedExt: ['pdf','png','jpg','jpeg'] };

  // Elements
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const fileInfo = document.getElementById('fileInfo');
  const fileNameEl = document.getElementById('fileName');
  const fileTypeEl = document.getElementById('fileType');
  const fileSizeEl = document.getElementById('fileSize');
  const imgPreview = document.getElementById('imagePreview');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const cancelBtn = document.getElementById('cancelBtn');
  const resetBtn = document.getElementById('resetBtn');
  const loading = document.getElementById('loading');
  const results = document.getElementById('results');
  const extractedTextEl = document.getElementById('extractedText');
  const analysisResults = document.getElementById('analysisResults');
  const quickStats = document.getElementById('quickStats');
  const error = document.getElementById('error');
  const progressContainer = document.getElementById('progressContainer');
  const progressBar = document.getElementById('progressBar');
  const copyTextBtn = document.getElementById('copyTextBtn');
  const copyHashtagsBtn = document.getElementById('copyHashtagsBtn');
  const downloadJsonBtn = document.getElementById('downloadJsonBtn');
  const maxMbSpan = document.getElementById('maxMb');
  const typesSpan = document.getElementById('types');
  const themeToggle = document.getElementById('themeToggle');

  let currentFile = null;
  let lastResponse = null;

  // Populate hints
  if (maxMbSpan) maxMbSpan.textContent = cfg.maxUploadMB;
  if (typesSpan) typesSpan.textContent = cfg.allowedExt.join(', ');

  // Theme
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
  themeToggle?.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
  });

  // Upload area interactions
  uploadArea.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
  ;['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => uploadArea.addEventListener(ev, preventDefaults, false));
  function preventDefaults(e){ e.preventDefault(); e.stopPropagation(); }
  uploadArea.addEventListener('dragenter', () => uploadArea.classList.add('hover'));
  uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('hover'));
  uploadArea.addEventListener('drop', (e) => {
    uploadArea.classList.remove('hover');
    handleFile(e.dataTransfer.files[0]);
  });

  function formatBytes(bytes){
    if (bytes === 0) return '0 B';
    const k = 1024; const sizes=['B','KB','MB','GB'];
    const i = Math.floor(Math.log(bytes)/Math.log(k));
    return parseFloat((bytes/Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function handleFile(file){
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!cfg.allowedExt.includes(ext)) {
      showError(`Unsupported file type: .${ext}. Allowed: ${cfg.allowedExt.join(', ')}`);
      return;
    }
    const maxBytes = cfg.maxUploadMB * 1024 * 1024;
    if (file.size > maxBytes) {
      showError(`File is too large. Max size is ${cfg.maxUploadMB}MB.`);
      return;
    }

    currentFile = file;
    fileNameEl.textContent = file.name;
    fileTypeEl.textContent = ext.toUpperCase();
    fileSizeEl.textContent = formatBytes(file.size);

    // Preview for images
    if (["png","jpg","jpeg"].includes(ext)) {
      imgPreview.src = URL.createObjectURL(file);
      imgPreview.style.display = 'block';
    } else {
      imgPreview.style.display = 'none';
    }

    uploadArea.style.display = 'none';
    fileInfo.style.display = 'block';
    error.style.display = 'none';
    results.style.display = 'none';
    resetBtn.style.display = 'inline-block';
  }

  cancelBtn.addEventListener('click', resetUI);
  resetBtn.addEventListener('click', resetUI);

  function resetUI(){
    currentFile = null;
    lastResponse = null;
    extractedTextEl.textContent = '';
    analysisResults.innerHTML = '';
    quickStats.innerHTML = '';
    fileInput.value = '';
    uploadArea.style.display = 'block';
    fileInfo.style.display = 'none';
    results.style.display = 'none';
    error.style.display = 'none';
    progressContainer.style.display = 'none';
    progressBar.style.width = '0%';
    imgPreview.style.display = 'none';
  }

  analyzeBtn.addEventListener('click', () => { if (currentFile) uploadAndAnalyze(currentFile); });

  function showError(msg){
    error.textContent = `Error: ${msg}`;
    error.style.display = 'block';
  }

  function uploadAndAnalyze(file){
    const formData = new FormData();
    formData.append('file', file);

    error.style.display = 'none';
    results.style.display = 'none';

    progressContainer.style.display = 'block';
    progressBar.style.width = '0%';

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload', true);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        progressBar.style.width = pct + '%';
      }
    };
    xhr.onload = () => {
      progressBar.style.width = '100%';
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          lastResponse = data;
          displayResults(data);
        } catch (err){
          showError('Invalid response from server.');
        }
      } else {
        try {
          const data = JSON.parse(xhr.responseText);
          showError(data.error || `Upload failed with status ${xhr.status}`);
        } catch {
          showError(`Upload failed with status ${xhr.status}`);
        }
      }
    };
    xhr.onerror = () => showError('Network error. Check your connection.');

    xhr.send(formData);
  }

  function classifySentiment(v){
    if (v > 0.2) return {label:'Positive', cls:'pos'};
    if (v < -0.2) return {label:'Negative', cls:'neg'};
    return {label:'Neutral', cls:'neu'};
  }

  function displayResults(data){
    extractedTextEl.textContent = data.extractedText || 'No text extracted.';

    const s = data.analysis.sentiment.compound;
    const sent = classifySentiment(s);
    const flesch = data.analysis.readability.flesch;
    const grade = data.analysis.readability.grade;
    const lenChars = data.analysis.length.chars;
    const lenWords = data.analysis.length.words;

    quickStats.innerHTML = `
      <span class="stat-chip">Sentiment: <span class="badge ${sent.cls}">${sent.label} (${s.toFixed(2)})</span></span>
      <span class="stat-chip">Flesch: <strong>${flesch.toFixed(2)}</strong></span>
      <span class="stat-chip">Grade: <strong>${grade.toFixed(1)}</strong></span>
      <span class="stat-chip">Chars: <strong>${lenChars}</strong></span>
      <span class="stat-chip">Words: <strong>${lenWords}</strong></span>
    `;

    const keywords = (data.analysis.keywords || []).map(k => `<span class="badge neu">${escapeHtml(k)}</span>`).join(' ');
    const hashtags = (data.analysis.hashtags || []).map(h => `<span class="badge pos">${escapeHtml(h)}</span>`).join(' ');
    const suggestions = (data.analysis.suggestions || []).map(s => `<li>${escapeHtml(s)}</li>`).join('');

    analysisResults.innerHTML = `
      <ul>
        <li><strong>File Name:</strong> ${escapeHtml(data.fileName)}</li>
        <li><strong>File Type:</strong> ${escapeHtml(data.type)}</li>
      </ul>
      <h4>Keywords</h4>
      <div>${keywords || '<em>None</em>'}</div>
      <h4>Suggested Hashtags</h4>
      <div id="hashtagsList">${hashtags || '<em>None</em>'}</div>
      <h4>Suggestions</h4>
      <ul>${suggestions || '<li><em>No suggestions</em></li>'}</ul>
    `;

    results.style.display = 'block';
  }

  copyTextBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(extractedTextEl.textContent || '');
      copyTextBtn.textContent = 'Copied!';
      setTimeout(() => (copyTextBtn.textContent = 'Copy Text'), 1200);
    } catch {}
  });

  copyHashtagsBtn?.addEventListener('click', async () => {
    if (!lastResponse) return;
    const tags = (lastResponse.analysis?.hashtags || []).join(' ');
    try {
      await navigator.clipboard.writeText(tags);
      copyHashtagsBtn.textContent = 'Copied!';
      setTimeout(() => (copyHashtagsBtn.textContent = 'Copy Hashtags'), 1200);
    } catch {}
  });

  downloadJsonBtn?.addEventListener('click', () => {
    if (!lastResponse) return;
    const blob = new Blob([JSON.stringify(lastResponse, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (lastResponse.fileName?.replace(/\.[^.]+$/, '') || 'analysis') + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  function escapeHtml(s){
    return String(s).replace(/[&<>"]+/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  }
});

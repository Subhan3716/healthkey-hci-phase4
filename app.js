/* HealthKey Phase 4 academic prototype. Uses synthetic records and browser-local data. */
(() => {
  'use strict';
  const STORE = 'healthkey-phase4-v1';
  const E = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clock = () => new Date().toLocaleString('en-PK',{dateStyle:'medium',timeStyle:'short'});
  const profiles = [
    {id:'ayesha',name:'A. Malik',full:'Ayesha Malik',role:'Patient',relationship:'Self'},
    {id:'father',name:'R. Malik',full:'Rashid Malik',role:'Dependent',relationship:'Father'}
  ];
  const clinical = {
    conditions:[{name:'Type 2 diabetes',detail:'Recorded 2021 · patient entered'},{name:'Hypertension',detail:'Recorded 2023 · patient entered'}],
    medicines:[{name:'Metformin',detail:'500 mg twice daily · current'},{name:'Amlodipine',detail:'5 mg daily · current'},{name:'Atorvastatin',detail:'10 mg daily · current'}],
    past:[{name:'Glimepiride',detail:'Stopped Jun 2024 · past medicine'}],
    allergies:[{name:'Penicillin',detail:'Rash · moderate · patient reported'}],
    reports:[
      {id:'r1',name:'HbA1c laboratory report',date:'12 Oct 2026',source:'Uploaded report'},
      {id:'r2',name:'Lipid profile',date:'08 Sep 2026',source:'Uploaded report'},
      {id:'r3',name:'Chest X-ray report',date:'17 Aug 2026',source:'Uploaded report'},
      {id:'r4',name:'Prescription summary',date:'21 Jul 2026',source:'Uploaded document'}
    ]
  };
  const dependentClinical = {
    conditions:[{name:'Hypertension',detail:'Recorded 2019 · patient entered'},{name:'Osteoarthritis',detail:'Recorded 2022 · patient entered'}],
    medicines:[{name:'Amlodipine',detail:'5 mg daily · current'},{name:'Paracetamol',detail:'500 mg as needed · current'}],
    past:[{name:'Ibuprofen',detail:'Stopped May 2025 · past medicine'}],
    allergies:[],
    reports:[
      {id:'r1',name:'Blood pressure log',date:'11 Oct 2026',source:'Uploaded report'},
      {id:'r2',name:'Knee X-ray report',date:'02 Sep 2026',source:'Uploaded report'},
      {id:'r3',name:'Prescription summary',date:'19 Aug 2026',source:'Uploaded document'},
      {id:'r4',name:'Clinic visit note',date:'03 Jul 2026',source:'Uploaded document'}
    ]
  };
  const recordsFor = id => id==='father' ? dependentClinical : clinical;
  const defaults = () => ({profile:'ayesha',language:'en',largeText:false,selected:['summary','medicines','allergies','r1'],recipient:'Dr. Hamza',duration:24,approved:false,caregiver:false,shares:[],history:[],doctorCode:'',viewedShare:null,report:'r1',toast:'',dialog:null,scenario:'normal',loading:false,selectionError:'',codeError:'',historyFilter:'all'});
  let s;
  try { s = {...defaults(),...JSON.parse(localStorage.getItem(STORE)||'{}')}; } catch { s=defaults(); }
  let route = (location.hash.match(/S-\d\d/)||[])[0] || 'S-01';
  const page = document.getElementById('app');
  const persist = () => { try { const {toast,dialog,loading,selectionError,codeError,...saved}=s; localStorage.setItem(STORE,JSON.stringify(saved)); } catch {} };
  const set = (partial,redraw=true) => { Object.assign(s,partial);persist();if(redraw)render(); };
  const go = (target) => {route=target;location.hash=target;window.scrollTo(0,0);render();};
  const toast = (msg) => {s.toast=msg;render();setTimeout(()=>{if(s.toast===msg){s.toast='';render();}},3200)};
  const profile = () => profiles.find(p=>p.id===s.profile)||profiles[0];
  const activeShares = () => s.shares.filter(x=>!x.revoked && new Date(x.expires)>new Date());
  const currentShare = () => s.viewedShare ? s.shares.find(x=>x.code===s.viewedShare) : activeShares()[0];
  const header = (id,title,back='S-01',right='') => `<header class="topbar"><button class="back" data-go="${back}" aria-label="Go back">‹</button><div class="topbar-title"><span class="topbar-sub">${id} · HEALTHKEY</span>${title}</div>${right}</header>`;
  const nav = (active='Home') => `<nav class="nav" aria-label="Main navigation">${[['Home','S-01','⌂'],['Profile','S-02','◉'],['Shares','S-07','⇄'],['Share','S-03','＋']].map(([label,id,icon])=>`<button data-go="${id}" class="${label===active?'active':''}" ${label===active?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</button>`).join('')}</nav>`;
  const button = (label,action,kind='',extra='') => `<button class="button ${kind}" data-action="${action}" ${extra}>${label}</button>`;
  const card = (title,body,more='') => `<section class="card"><div class="card-header"><h3>${title}</h3>${more}</div>${body}</section>`;
  const banner = (body,kind='') => `<div class="banner ${kind}">${body}</div>`;
  const step = n => `<div class="stepbar" aria-label="Sharing step ${n} of 3">${[1,2,3].map(i=>`<span class="${i<=n?'done':''}"></span>`).join('')}</div>`;
  const empty = (symbol,title,detail,action='') => `<div class="center"><div class="empty-illustration" aria-hidden="true">${symbol}</div><h2 class="page-title">${title}</h2><p class="lead">${detail}</p>${action}</div>`;
  const demo = () => location.search.includes('demo=1') ? `<div class="demo-controls"><strong>Demo scenarios</strong><br>${[['normal','Normal'],['empty','Empty'],['loading','Loading'],['error','Server error'],['offline','Offline']].map(([v,l])=>`<button data-scenario="${v}">${l}</button>`).join('')}</div>` : '';
  const footer = (body,active='Home') => `<main class="content">${body}${demo()}</main>${nav(active)}`;
  const formatExpiry = iso => new Date(iso).toLocaleString('en-PK',{dateStyle:'medium',timeStyle:'short'});
  const qrMarkup = code => { try { const qr=qrcode(0,'M');qr.addData(code);qr.make();return qr.createSvgTag(4,0); } catch { return ''; } };
  const remaining = iso => {const m=Math.max(0,Math.ceil((new Date(iso)-new Date())/60000));return m>=60?`${Math.floor(m/60)} h ${m%60} min`:`${m} min`;};
  const selectedLabels = () => [
    ['summary','Health summary'],['medicines',`Current medicines (${recordsFor(s.profile).medicines.length})`],['past',`Past medicines (${recordsFor(s.profile).past.length})`],['allergies',`Allergies & reactions (${recordsFor(s.profile).allergies.length})`],
    ...recordsFor(s.profile).reports.map(r=>[r.id,r.name])
  ].filter(([id])=>s.selected.includes(id)).map(([,v])=>v);
  const contents = {
    'S-01': () => {
      const d=recordsFor(s.profile);
      const allergy=d.allergies.length?`<p><strong>${E(d.allergies[0].name)}</strong></p><p>${E(d.allergies[0].detail)}</p>`:'<p><strong>Not recorded</strong></p><p>Do not assume there are no known allergies.</p>';
      return footer(`<p class="eyebrow">Doctor-ready health summary</p><h1 class="page-title">Good day, ${E(profile().name)}</h1><p class="lead">Keep your key health facts ready for your next appointment.</p><div class="row" style="margin-bottom:16px"><span class="pill">Active profile: ${E(profile().full)}</span><button class="link" data-go="S-14">Language & text size</button></div>${banner('Only records you select will be shared. Every share has an expiry and can be revoked.')}${card('Allergies & reactions',allergy)}${card('Current medicines',`<p><strong>${d.medicines.length} active medicines</strong></p><p>${E(d.medicines.map(x=>x.name).join(', '))}</p>`)}${card('Conditions',`<p>${E(d.conditions.map(x=>x.name).join(' · '))}</p>`)}<div class="footer-actions">${button('Start New Share','start-share')}${button('Doctor access demo','doctor-view','secondary')}</div><h2 class="section-title">Your records</h2>${card('Reports & prescriptions',`<p>${d.reports.length} dated documents · latest: ${E(d.reports[0].name)}, ${E(d.reports[0].date)}</p><button class="link" data-go="S-04">Choose records to share</button>`)}`, 'Home');
    },
    'S-02': () => footer(`<p class="eyebrow">Caregiver task · T3</p><h1 class="page-title">Profile & dependents</h1><p class="lead">Confirm whose records you are viewing before preparing a share.</p>${profiles.map(p=>`<button class="profile-option ${s.profile===p.id?'selected':''}" data-profile="${p.id}" aria-pressed="${s.profile===p.id}"><strong>${E(p.full)}</strong><span>${p.role} · ${p.relationship}${s.profile===p.id?' · Active profile':''}</span></button>`).join('')}${banner('Caregiver-prepared shares require the patient’s explicit approval before a code is created.','warning')}<div class="footer-actions">${button('Prepare share for '+E(profile().name),'caregiver-share')}${button('Language & accessibility','accessibility','secondary')}</div>`, 'Profile'),
    'S-03': () => footer(`<p class="eyebrow">Controlled access</p><h1 class="page-title">Share records</h1><p class="lead">Send only the medical information needed for this consultation.</p>${card('Create a temporary share',`<p>Choose records, review them and set a clear expiry before creating a code.</p><div class="spacer"></div>${button('New Temporary Share','start-share')}`)}${card('Manage access',`<div class="stack"><button class="link" data-go="S-07">Active shares (${activeShares().length})</button><button class="link" data-go="S-09">Access history</button></div>`)}${banner('Doctor access is read-only. You can stop an active share at any time.')}`, 'Share'),
    'S-04': () => {
      if(s.scenario==='loading')return footer(`${step(1)}<h1 class="page-title">Choose What to Share</h1>${[1,2,3,4].map(()=>`<div class="card"><div class="skeleton" style="width:62%"></div><div class="skeleton" style="width:90%"></div></div>`).join('')}`,'Share');
      if(s.scenario==='error')return footer(empty('!','Records could not load','Your selection was kept. Check your connection and try again.',button('Try again','reset-scenario')),'Share');
      if(s.scenario==='empty')return footer(empty('＋','No records yet','Add health details before creating a share.',button('Go to Home','home')),'Share');
      const d=recordsFor(s.profile);
      const allergyHint=d.allergies.length?`${d.allergies[0].name} · ${d.allergies[0].detail}`:'Not recorded; this does not mean no known allergies';
      const checks=[['summary','Health summary','Conditions and key medical facts · patient entered'],['medicines',`Current medicines (${d.medicines.length})`,'Only medicines marked current'],['past',`Past medicines (${d.past.length})`,'Stopped medicine; clearly labelled as past'],['allergies',`Allergies & reactions (${d.allergies.length})`,allergyHint]];
      return footer(`${step(1)}<p class="eyebrow">Step 1 of 3 · Select</p><h1 class="page-title">Choose What to Share</h1><p class="lead">The doctor will see only the items checked below.</p>${checks.map(([id,label,detail])=>`<label class="check-row"><input type="checkbox" data-select="${id}" ${s.selected.includes(id)?'checked':''}><span><strong>${label}</strong><small>${E(detail)}</small></span></label>`).join('')}<h2 class="section-title">Reports & prescriptions</h2><p class="small">Choose individual files by name and date.</p>${d.reports.map(r=>`<label class="check-row"><input type="checkbox" data-select="${r.id}" ${s.selected.includes(r.id)?'checked':''}><span><strong>${E(r.name)}</strong><small>${E(r.date)} · ${E(r.source)}</small></span></label>`).join('')}${s.selectionError?banner(E(s.selectionError),'error'):''}<div class="footer-actions">${button('Continue to review','review')}</div>`,'Share');
    },
    'S-05': () => footer(`${step(2)}<p class="eyebrow">Step 2 of 3 · Check</p><h1 class="page-title">Review Before Sharing</h1><p class="lead">Confirm the patient, selected records and expiry before creating access.</p>${card('Patient',`<p><strong>${E(profile().full)}</strong> · ${s.caregiver?'Caregiver-prepared':'Patient-prepared'} share</p>`,`<button class="link" data-go="S-02">Edit</button>`)}<div class="field"><label for="recipient">Recipient</label><input id="recipient" name="recipient" autocomplete="off" value="${E(s.recipient)}" placeholder="Doctor or clinic name"><span class="field-hint">Shown to the patient in Active Shares.</span></div>${card('Selected records',`<p>${selectedLabels().map(E).join('<br>')}</p>`,`<button class="link" data-go="S-04">Edit</button>`)}${card('Access duration',`<div class="range">${[1,24,72].map(h=>`<button data-duration="${h}" class="${s.duration===h?'selected':''}" aria-pressed="${s.duration===h}">${h===1?'1 hour':h===24?'24 hours':'72 hours'}</button>`).join('')}</div><p style="margin-top:10px"><strong>Expires:</strong> ${formatExpiry(new Date(Date.now()+s.duration*3600000))}</p>`)}<label class="check-row"><input type="checkbox" id="approval" data-approve ${s.approved?'checked':''}><span><strong>${s.caregiver?'Patient has approved this share':'I approve this share'}</strong><small>${s.caregiver?'Confirm this with the patient before continuing.':'Nothing is shared until you create the code.'}</small></span></label>${s.selectionError?banner(E(s.selectionError),'error'):''}<div class="footer-actions">${button('Create temporary code','create-share')}</div>`, 'Share'),
    'S-06': () => {const sh=s.shares.find(x=>x.code===s.viewedShare)||activeShares()[0];return footer(`${step(3)}<p class="eyebrow">Step 3 of 3 · Complete</p><h1 class="page-title">Temporary access is ready</h1>${banner('Shared successfully. The doctor can view selected records only.','success')}${sh?`${card('Give this code to the doctor',`<span class="code" aria-label="Access code ${E(sh.code)}">${E(sh.code)}</span><div class="qr" aria-label="QR code containing access code ${E(sh.code)}">${qrMarkup(sh.code)}</div><p class="center">Scanning this QR reveals the same code. Enter it in Doctor Access on this demo device.</p><p class="center"><strong>Expires:</strong> ${formatExpiry(sh.expires)}</p>`)}`:''}<div class="footer-actions">${button('Copy code','copy-code')}${button('Manage active share','active-shares','secondary')}${button('Done · Back to Home','home','text')}</div>`, 'Share')},
    'S-07': () => {const list=activeShares();if(s.scenario==='loading')return footer(`<h1 class="page-title">Active Shares</h1>${[1,2,3].map(()=>`<div class="card"><div class="skeleton"></div><div class="skeleton" style="width:60%"></div></div>`).join('')}`,'Shares');if(s.scenario==='error')return footer(empty('!','Shares could not load','Check your connection and try again.',button('Try again','reset-scenario')),'Shares');return footer(`<p class="eyebrow">Control who can view records</p><h1 class="page-title">Active Shares</h1><p class="lead">Revoke access whenever you need to.</p>${list.length&&s.scenario!=='empty'?list.map(sh=>card(E(sh.recipient),`<p><span class="status-dot"></span>Active · ${remaining(sh.expires)} remaining</p><p>${sh.selected.length} selected items · Expires ${formatExpiry(sh.expires)}</p><div class="spacer"></div><button class="button secondary" data-revoke="${E(sh.code)}">Revoke access</button>`)).join(''):empty('◌','No active shares','No one currently has access to these records.',button('Start New Share','start-share'))}${button('View access history','history','text')}`,'Shares');},
    'S-08': () => {const sh=s.shares.find(x=>x.code===s.viewedShare);return footer(`<p class="eyebrow">Safety confirmation</p><h1 class="page-title">Revoke Access</h1>${banner('This will stop the doctor from opening the records with this code.','warning')}${sh?card('Access to remove',`<p><strong>${E(sh.recipient)}</strong></p><p>Code ${E(sh.code)} · ${sh.selected.length} selected items</p>`):''}<div class="footer-actions">${button('Revoke this access','confirm-revoke','danger')}${button('Keep sharing','active-shares','secondary')}</div>`,'Shares')},
    'S-09': () => footer(`<p class="eyebrow">Your record of access</p><h1 class="page-title">Access History</h1><p class="lead">See when a code was created, viewed or revoked.</p><div class="range">${[['all','All'],['created','Created'],['viewed','Viewed'],['revoked','Revoked']].map(([v,l])=>`<button data-filter="${v}" class="${s.historyFilter===v?'selected':''}">${l}</button>`).join('')}</div><div class="spacer"></div>${s.history.filter(x=>s.historyFilter==='all'||x.action===s.historyFilter).length?s.history.filter(x=>s.historyFilter==='all'||x.action===s.historyFilter).slice().reverse().map(h=>card(E(h.action[0].toUpperCase()+h.action.slice(1)),`<p>${E(h.recipient)} · code ${E(h.code)}</p><p>${E(h.at)}</p>`)).join(''):empty('◷','No activity to show','Sharing and access events will appear here.')}`,'Shares'),
    'S-10': () => `<main class="content"><p class="eyebrow">Doctor task · T2</p><h1 class="page-title">Enter patient access code</h1><p class="lead">Use the temporary code provided by the patient. No medical information appears until it is valid.</p>${banner('Read-only access · valid only until its displayed expiry.')}<div class="field"><label for="code">Six-character code</label><input id="code" name="code" value="${E(s.doctorCode)}" maxlength="7" inputmode="text" autocapitalize="characters" autocomplete="off" placeholder="e.g. 7K4-P9Q" aria-invalid="${!!s.codeError}"><span class="field-hint">Enter letters and numbers; the dash is optional.</span>${s.codeError?`<span class="field-error">${E(s.codeError)}</span>`:''}</div>${button('Open patient summary','verify-code')}<div class="spacer"></div>${button('Return to patient Home','home','text')}${demo()}</main>`,
    'S-11': () => `<main class="content">${empty('!','Code unavailable','The code is invalid, expired or revoked. No patient information has been shown.',button('Try another code','retry-code'))}${button('Return to Home','home','text')}${demo()}</main>`,
    'S-12': () => {
      const sh=currentShare();
      if(s.scenario==='loading')return `<main class="content"><h1 class="page-title">Patient Summary</h1>${[1,2,3,4].map(()=>`<div class="card"><div class="skeleton"></div><div class="skeleton" style="width:70%"></div></div>`).join('')}${demo()}</main>`;
      if(s.scenario==='error')return `<main class="content">${empty('!','Summary could not load','Your code was kept. Try again or ask the patient for a new share.',button('Try again','reset-scenario'))}${demo()}</main>`;
      if(s.scenario==='empty')return `<main class="content">${empty('◌','No shared records','The patient has not selected any information for this code.',button('Enter another code','retry-code'))}${demo()}</main>`;
      if(!sh||sh.revoked||new Date(sh.expires)<=new Date())return contents['S-11']();
      const d=recordsFor(sh.profile);
      const chosen=id=>sh.selected.includes(id);
      const report=d.reports.find(r=>sh.selected.includes(r.id));
      const allergy=d.allergies.length?`<p><strong>${E(d.allergies[0].name)}</strong></p><p>${E(d.allergies[0].detail)}</p>`:'<p><strong>Not recorded</strong></p><p>Do not assume there are no known allergies.</p>';
      return `<main class="content"><p class="eyebrow">Doctor view · read only</p><h1 class="page-title">Patient Summary</h1><div class="row" style="margin-bottom:16px"><span class="pill">${E(sh.patient)}</span><span class="pill warning">${remaining(sh.expires)} access left</span></div>${banner('This summary contains only patient-approved records. Verify clinical decisions against original sources.')}${chosen('allergies')?card('Allergies & reactions',allergy):''}${chosen('summary')?card('Current conditions',d.conditions.map(x=>`<div class="record"><strong>${E(x.name)}</strong><span class="record-sub">${E(x.detail)}</span></div>`).join('<div class="hr"></div>')):''}${chosen('medicines')?card(`Current medicines (${d.medicines.length})`,d.medicines.map(x=>`<div class="record"><strong>${E(x.name)}</strong><span class="record-sub">${E(x.detail)}</span></div>`).join('<div class="hr"></div>')):''}${chosen('past')?card('Past medicines · stopped',d.past.map(x=>`<p>${E(x.name)} · ${E(x.detail)}</p>`).join('')):''}${report?card('Selected report',`<span class="record-tag">${E(report.source)}</span><p><strong>${E(report.name)}</strong></p><p>${E(report.date)}</p><div class="spacer"></div>${button('Open Original Report','open-report','secondary')}`):''}<div class="footer-actions">${button('Enter another code','retry-code','text')}</div>${demo()}</main>`;
    },
    'S-13': () => {const sh=currentShare();const r=recordsFor(sh?.profile).reports.find(x=>x.id===s.report && sh?.selected.includes(x.id));if(!sh||sh.revoked||new Date(sh.expires)<=new Date()||!r)return contents['S-11']();return `<main class="content"><p class="eyebrow">Original source</p><h1 class="page-title">${E(r.name)}</h1>${banner('Demo document: sample content only. Confirm the original uploaded file in a real clinical workflow.','warning')}${card('Report details',`<p><strong>Date:</strong> ${E(r.date)}</p><p><strong>Source:</strong> ${E(r.source)}</p><p><strong>Patient:</strong> ${E(sh.patient)}</p>`)}${card('Sample preview',`<p>${r.name==='HbA1c laboratory report'?'HbA1c: 7.1%':'Preview details are not included in this demo.'}</p><p>Academic demonstration data; no real patient record is stored.</p>`)}${button('Back to patient summary','summary','secondary')}${demo()}</main>`;},
    'S-14': () => footer(`<p class="eyebrow">Personal preferences</p><h1 class="page-title">Language & Accessibility</h1><p class="lead">Choose a comfortable reading size and language.</p>${card('Text size',`<div class="range"><button data-text-size="normal" class="${!s.largeText?'selected':''}">Standard</button><button data-text-size="large" class="${s.largeText?'selected':''}">Larger text</button></div><p style="margin-top:10px">Changes apply immediately to the app.</p>`)}${card('Language',`<div class="range"><button data-language="en" class="${s.language==='en'?'selected':''}">English</button><button data-language="ur" class="${s.language==='ur'?'selected':''}">اردو</button></div><p style="margin-top:10px">${s.language==='ur'?'صحت کا خلاصہ · ریکارڈ شیئر کریں':'Health summary · Share records'}</p>`)}${banner('Controls have visible labels, keyboard focus and large touch targets.')}${button('Back to Home','home','secondary')}`,'Profile')
  };
  const backs={'S-02':'S-01','S-03':'S-01','S-04':'S-03','S-05':'S-04','S-06':'S-05','S-07':'S-03','S-08':'S-07','S-09':'S-07','S-10':'S-01','S-11':'S-10','S-12':'S-10','S-13':'S-12','S-14':'S-01'};
  const titles={'S-01':'Home','S-02':'Profile & Dependents','S-03':'Share','S-04':'Choose What to Share','S-05':'Review Before Sharing','S-06':'Share Code / QR','S-07':'Active Shares','S-08':'Revoke Access','S-09':'Access History','S-10':'Doctor: Enter Code','S-11':'Expired / Invalid Code','S-12':'Doctor: Patient Summary','S-13':'Open Original Report','S-14':'Language & Accessibility'};
  function render(){
    if(!contents[route]) route='S-01';
    const special=['S-10','S-11','S-12','S-13'].includes(route);
    const top=route==='S-01'?`<header class="topbar"><span class="brand">HealthKey</span><span style="flex:1"></span><button class="topbar-action" data-go="S-14">Aa · Language</button></header>`:header(route,titles[route],backs[route],route==='S-12'?'<span class="pill">READ ONLY</span>':'');
    page.innerHTML=`<div class="shell ${s.largeText?'large-text':''}">${s.scenario==='offline'?'<div class="offline-top">No internet · locally saved information remains available</div>':''}${top}${contents[route]()}${s.toast?`<div class="toast" role="status">${E(s.toast)}</div>`:''}${s.dialog?`<div class="dialog-backdrop"><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title"><h2 id="dialog-title">${E(s.dialog.title)}</h2><p>${E(s.dialog.body)}</p><div class="button-row">${button('Cancel','dialog-close','secondary')}${button('Continue',s.dialog.action)}</div></div></div>`:''}</div>`;
    document.title=`${titles[route]} | HealthKey`;
  }
  function act(action){
    if(action==='home')return go('S-01');if(action==='start-share'){set({caregiver:s.profile==='father',approved:false,selectionError:''},false);return go('S-04')}
    if(action==='caregiver-share'){set({caregiver:true,approved:false},false);return go('S-04')}
    if(action==='doctor-view')return go('S-10');if(action==='accessibility')return go('S-14');
    if(action==='review'){if(!s.selected.length){set({selectionError:'Choose at least one record before continuing.'});return}set({selectionError:''},false);return go('S-05')}
    if(action==='create-share'){
      if(!s.recipient.trim())return set({selectionError:'Enter the doctor or clinic name.'});
      if(!s.approved)return set({selectionError:'Confirm patient approval before creating a code.'});
      const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let raw='';const random=new Uint8Array(6);crypto.getRandomValues(random);random.forEach(v=>raw+=chars[v%chars.length]);const code=raw.slice(0,3)+'-'+raw.slice(3);
      const share={code,patient:profile().full,profile:s.profile,recipient:s.recipient.trim(),selected:[...s.selected],created:new Date().toISOString(),expires:new Date(Date.now()+s.duration*3600000).toISOString(),revoked:false};
      s.shares.push(share);s.history.push({action:'created',code,recipient:share.recipient,at:clock()});set({approved:false,selectionError:'',viewedShare:code},false);return go('S-06');
    }
    if(action==='copy-code'){const c=s.shares.find(x=>x.code===s.viewedShare)?.code;if(c&&navigator.clipboard)navigator.clipboard.writeText(c).then(()=>toast('Code copied. Share it only with your doctor.'),()=>toast('Select and copy the code shown above.'));return}
    if(action==='active-shares')return go('S-07');if(action==='history')return go('S-09');
    if(action==='confirm-revoke'){const sh=s.shares.find(x=>x.code===s.viewedShare);if(sh){sh.revoked=true;s.history.push({action:'revoked',code:sh.code,recipient:sh.recipient,at:clock()});persist()}go('S-07');return toast('Access revoked. This code no longer opens records.')}
    if(action==='verify-code'){
      const code=s.doctorCode.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==6)return set({codeError:'Enter the six letters and numbers from the patient’s code.'});
      const sh=s.shares.find(x=>x.code.replace('-','')===code);if(!sh||sh.revoked||new Date(sh.expires)<=new Date())return go('S-11');
      s.viewedShare=sh.code;s.history.push({action:'viewed',code:sh.code,recipient:sh.recipient,at:clock()});set({codeError:''},false);return go('S-12');
    }
    if(action==='retry-code'){set({doctorCode:'',codeError:''},false);return go('S-10')}
    if(action==='open-report'){const sh=currentShare();s.report=sh?.selected.find(x=>x.startsWith('r'))||'r1';persist();return go('S-13')}
    if(action==='summary')return go('S-12');if(action==='reset-scenario')return set({scenario:'normal'});
    if(action==='dialog-close')return set({dialog:null});
  }
  page.addEventListener('click',e=>{
    const goTarget=e.target.closest('[data-go]');if(goTarget){go(goTarget.dataset.go);return}
    const action=e.target.closest('[data-action]');if(action){act(action.dataset.action);return}
    const prof=e.target.closest('[data-profile]');if(prof){set({profile:prof.dataset.profile,caregiver:prof.dataset.profile==='father',selected:['summary','medicines','allergies','r1'],approved:false});return}
    const dur=e.target.closest('[data-duration]');if(dur){set({duration:Number(dur.dataset.duration)});return}
    const rv=e.target.closest('[data-revoke]');if(rv){set({viewedShare:rv.dataset.revoke},false);go('S-08');return}
    const fil=e.target.closest('[data-filter]');if(fil){set({historyFilter:fil.dataset.filter});return}
    const sz=e.target.closest('[data-text-size]');if(sz){set({largeText:sz.dataset.textSize==='large'});return}
    const lang=e.target.closest('[data-language]');if(lang){set({language:lang.dataset.language});return}
    const sc=e.target.closest('[data-scenario]');if(sc){set({scenario:sc.dataset.scenario});return}
  });
  page.addEventListener('change',e=>{const t=e.target;if(t.dataset.select){const a=new Set(s.selected);t.checked?a.add(t.dataset.select):a.delete(t.dataset.select);set({selected:[...a],selectionError:''});}if(t.dataset.approve!==undefined)set({approved:t.checked,selectionError:''});});
  page.addEventListener('input',e=>{const t=e.target;if(t.name==='recipient'){s.recipient=t.value;persist()}if(t.name==='code'){s.doctorCode=t.value.toUpperCase();s.codeError='';persist();}});
  window.addEventListener('hashchange',()=>{const next=(location.hash.match(/S-\d\d/)||[])[0];if(next&&next!==route){route=next;render()}});
  render();
})();

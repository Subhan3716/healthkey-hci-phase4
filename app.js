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
      {id:'r1',name:'HbA1c laboratory report',date:'12 Oct 2026',source:'Uploaded report',detail:'Sample HbA1c result: 7.1%.',filePath:'assets/demo_reports/ayesha_hba1c.pdf'},
      {id:'r2',name:'Lipid profile',date:'08 Sep 2026',source:'Uploaded report',detail:'Sample total cholesterol result: 181 mg/dL.',filePath:'assets/demo_reports/ayesha_lipid.pdf'},
      {id:'r3',name:'Chest X-ray report',date:'17 Aug 2026',source:'Uploaded report',detail:'Sample report: no acute finding recorded.',filePath:'assets/demo_reports/ayesha_xray.pdf'},
      {id:'r4',name:'Prescription summary',date:'21 Jul 2026',source:'Uploaded document',detail:'Sample list of medicines and doses.',filePath:'assets/demo_reports/ayesha_prescription.pdf'}
    ]
  };
  const dependentClinical = {
    conditions:[{name:'Hypertension',detail:'Recorded 2019 · patient entered'},{name:'Osteoarthritis',detail:'Recorded 2022 · patient entered'}],
    medicines:[{name:'Amlodipine',detail:'5 mg daily · current'},{name:'Paracetamol',detail:'500 mg as needed · current'}],
    past:[{name:'Ibuprofen',detail:'Stopped May 2025 · past medicine'}],
    allergies:[],
    reports:[
      {id:'r1',name:'Blood pressure log',date:'11 Oct 2026',source:'Uploaded report',detail:'Sample recorded reading: 132/82 mmHg.',filePath:'assets/demo_reports/rashid_bp.pdf'},
      {id:'r2',name:'Knee X-ray report',date:'02 Sep 2026',source:'Uploaded report',detail:'Sample report: degenerative changes noted.',filePath:'assets/demo_reports/rashid_xray.pdf'},
      {id:'r3',name:'Prescription summary',date:'19 Aug 2026',source:'Uploaded document',detail:'Sample current medicines and doses.',filePath:'assets/demo_reports/rashid_prescription.pdf'},
      {id:'r4',name:'Clinic visit note',date:'03 Jul 2026',source:'Uploaded document',detail:'Sample follow-up visit note.',filePath:'assets/demo_reports/rashid_visit.pdf'}
    ]
  };
  const copy = value => JSON.parse(JSON.stringify(value));
  const seedRecords = () => ({ayesha:copy(clinical),father:copy(dependentClinical)});
  const defaults = () => ({profile:'ayesha',language:'en',largeText:false,selected:['summary','medicines','allergies','r1'],recipient:'Dr. Hamza',duration:24,approved:false,caregiver:false,shares:[],history:[],doctorCode:'',viewedShare:null,doctorVerifiedCode:null,report:'r1',toast:'',dialog:null,scenario:'normal',loading:false,selectionError:'',codeError:'',historyFilter:'all',records:seedRecords(),editorCategory:'allergies',editorIndex:null,editorOpen:false,editorError:''});
  let s;
  try { s = {...defaults(),...JSON.parse(localStorage.getItem(STORE)||'{}')}; } catch { s=defaults(); }
  if(!s.records || !s.records.ayesha || !s.records.father) s.records=seedRecords();
  for(const id of ['ayesha','father']) for(const key of ['conditions','medicines','past','allergies','reports']) if(!Array.isArray(s.records[id][key])) s.records[id][key]=[];
  for(const [id,seed] of Object.entries({ayesha:clinical,father:dependentClinical})) for(const report of s.records[id].reports){const original=seed.reports.find(r=>r.id===report.id&&r.name===report.name);if(original){if(!report.detail)report.detail=original.detail;if(!report.filePath)report.filePath=original.filePath}}
  const recordsFor = id => s.records[id] || s.records.ayesha;
  const snapshotFor = (id,selected) => {
    const d=recordsFor(id),has=key=>selected.includes(key);
    return {conditions:has('summary')?copy(d.conditions):[],medicines:has('medicines')?copy(d.medicines):[],past:has('past')?copy(d.past):[],allergies:has('allergies')?copy(d.allergies):[],reports:copy(d.reports.filter(r=>has(r.id)))};
  };
  const ensureDoctorDemo = () => {
    if (s.shares.length) return;
    const selected = ['summary','medicines','allergies','r1'];
    const share = {
      code:'7K4-P9Q', patient:'Ayesha Malik', profile:'ayesha',
      recipient:'Dr. Hamza', selected,
      records:snapshotFor('ayesha',selected),
      created:new Date().toISOString(),
      expires:new Date(Date.now()+24*3600000).toISOString(),
      revoked:false, demo:true
    };
    s.shares.push(share);
    s.history.push({action:'created',code:share.code,recipient:share.recipient,at:clock()});
  };
  for(const sh of s.shares) if(!sh.records) sh.records=snapshotFor(sh.profile,sh.selected);
  let route = (location.hash.match(/S-\d\d/)||[])[0] || 'S-01';
  const page = document.getElementById('app');
  const persist = () => { try { const {toast,dialog,loading,selectionError,codeError,...saved}=s; localStorage.setItem(STORE,JSON.stringify(saved)); return true; } catch { return false; } };
  const set = (partial,redraw=true) => { Object.assign(s,partial);persist();if(redraw)render(); };
  const go = (target) => {s.toast='';route=target;location.hash=target;window.scrollTo(0,0);render();};
  const toast = (msg) => {s.toast=msg;render();setTimeout(()=>{if(s.toast===msg){s.toast='';render();}},3200)};
  const profile = () => profiles.find(p=>p.id===s.profile)||profiles[0];
  const activeShares = () => s.shares.filter(x=>!x.revoked && new Date(x.expires)>new Date());
  const currentShare = () => s.viewedShare ? s.shares.find(x=>x.code===s.viewedShare) : activeShares()[0];
  const header = (id,title,back='S-01',right='') => `<header class="topbar"><button class="back" data-go="${back}" aria-label="Go back">‹</button><div class="topbar-title"><span class="topbar-sub">${id} · HEALTHKEY</span>${title}</div>${right}</header>`;
  const nav = (active='Home') => `<nav class="nav" aria-label="Main navigation">${[['Home','S-01','⌂'],['Profile','S-02','◉'],['Shares','S-07','⇄'],['Share','S-03','＋']].map(([label,id,icon])=>`<button data-go="${id}" class="${label===active?'active':''}" ${label===active?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</button>`).join('')}</nav>`;
  const button = (label,action,kind='',extra='') => `<button type="button" class="button ${kind}" data-action="${action}" ${extra}>${label}</button>`;
  const card = (title,body,more='') => `<section class="card"><div class="card-header"><h3>${title}</h3>${more}</div>${body}</section>`;
  const editCard = (category,title,body) => `<button class="card edit-card" data-edit-category="${category}" aria-label="Edit ${title}"><span class="card-header"><strong>${title}</strong><span class="edit-hint">Edit ›</span></span><span class="card-detail">${body}</span></button>`;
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
  const categoryNames={allergies:'Allergies & reactions',medicines:'Current medicines',past:'Past medicines',conditions:'Conditions',reports:'Reports & prescriptions'};
  const dateText = date => /^\d{4}-\d\d-\d\d$/.test(date||'') ? new Date(`${date}T12:00:00`).toLocaleDateString('en-PK',{day:'2-digit',month:'short',year:'numeric'}) : (date||'Date not recorded');
  const dateInput = date => {if(/^\d{4}-\d\d-\d\d$/.test(date||''))return date;const parsed=new Date(date);return Number.isNaN(parsed.getTime())?'':parsed.toISOString().slice(0,10)};
  const recordDetail = (item,category) => category==='reports' ? `${dateText(item.date)} · ${item.source||'Patient entered'}` : (item.detail||'No details added');
  const recordEditor = () => {
    const category=categoryNames[s.editorCategory]?s.editorCategory:'allergies', items=recordsFor(s.profile)[category],editing=s.editorOpen,existing=s.editorIndex===null?null:items[s.editorIndex];
    const form=editing?`<form id="record-form" class="record-form"><h2 class="section-title">${existing?'Edit':'Add'} ${category==='reports'?'report':'record'}</h2><div class="field"><label for="record-name">${category==='reports'?'Report title':category==='medicines'||category==='past'?'Medicine name':category==='conditions'?'Condition name':'Allergy name'}</label><input id="record-name" name="name" maxlength="100" required value="${E(existing?.name||'')}" placeholder="${category==='allergies'?'e.g. Penicillin':category==='medicines'?'e.g. Metformin':'Enter a clear name'}"></div>${category==='reports'?`<div class="field"><label for="record-date">Report date</label><input id="record-date" type="date" name="date" required value="${E(dateInput(existing?.date))}"></div><div class="field"><label for="record-source">Source</label><input id="record-source" name="source" maxlength="80" value="${E(existing?.source||'Patient entered')}" placeholder="e.g. City Lab"></div><div class="field"><label for="record-detail">Report summary</label><textarea id="record-detail" name="detail" rows="3" maxlength="500" placeholder="A short summary of this demo report">${E(existing?.detail||'')}</textarea></div><div class="field"><label for="record-file">Attach a sample PDF or image (optional, max 800 KB)</label><input id="record-file" type="file" name="file" accept="application/pdf,image/png,image/jpeg"><span class="field-hint">Stored in this browser for the demo. ${existing?.fileData?'An attachment is saved; choosing another replaces it.':''}</span></div>`:`<div class="field"><label for="record-detail">${category==='allergies'?'Reaction, severity and source':category==='medicines'?'Dose and frequency':category==='past'?'Dose and stop date':'Details and date'}</label><textarea id="record-detail" name="detail" rows="3" maxlength="300" required placeholder="Add clear details">${E(existing?.detail||'')}</textarea></div>`}${s.editorError?banner(E(s.editorError),'error'):''}<div class="footer-actions"><button class="button" type="submit">Save record</button>${button('Cancel','cancel-record','secondary')}</div></form>`:'';
    return footer(`<p class="eyebrow">Patient records · demo data</p><h1 class="page-title">My Health Records</h1><p class="lead">Viewing ${E(profile().full)}. Add or edit sample records before sharing. Changes stay in this browser.</p><div class="category-tabs" role="group" aria-label="Record categories">${Object.entries(categoryNames).map(([key,label])=>`<button data-edit-category="${key}" class="${category===key?'selected':''}" aria-pressed="${category===key}">${label}</button>`).join('')}</div><h2 class="section-title">${categoryNames[category]}</h2>${items.length?items.map((item,i)=>`<div class="card record-item"><div><strong>${E(item.name)}</strong><p>${E(recordDetail(item,category))}</p></div><div class="record-actions"><button class="link" data-edit-index="${i}" aria-label="Edit ${E(item.name)}">Edit</button><button class="link danger-link" data-delete-index="${i}" aria-label="Delete ${E(item.name)}">Delete</button></div></div>`).join(''):empty('＋','Nothing recorded yet','Add a sample record to make this section visible in the patient summary.')}${form}<div class="footer-actions">${!editing?button('Add '+(category==='reports'?'report':'record'),'add-record'):''}${button('Back to Home','home','secondary')}</div>`,'Home');
  };
  const contents = {
    'S-01': () => {
      const d=recordsFor(s.profile), latest=d.reports.slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
      return footer(`<p class="eyebrow">Doctor-ready health summary</p><h1 class="page-title">Good day, ${E(profile().name)}</h1><p class="lead">Keep your key health facts ready for your next appointment.</p><div class="row" style="margin-bottom:16px"><span class="pill">Active profile: ${E(profile().full)}</span><button class="link" data-go="S-14">Language & text size</button></div>${banner('Only records you select will be shared. Every share has an expiry and can be revoked.')}<div class="footer-actions">${button('Start New Share','start-share')}${button('Doctor access demo','doctor-view','secondary')}</div><p class="small">Tap a record card to add or edit sample information.</p>${editCard('allergies','Allergies & reactions',d.allergies.length?E(d.allergies.map(x=>`${x.name} · ${x.detail}`).join('; ')):'Not recorded · status unknown')}${editCard('medicines','Current medicines',d.medicines.length?E(`${d.medicines.length} active · ${d.medicines.map(x=>x.name).join(', ')}`):'No current medicines recorded')}${editCard('conditions','Conditions',d.conditions.length?E(d.conditions.map(x=>x.name).join(' · ')):'No conditions recorded')}${editCard('past','Past medicines',d.past.length?E(d.past.map(x=>x.name).join(', ')):'No past medicines recorded')}<h2 class="section-title">Your records</h2>${editCard('reports','Reports & prescriptions',d.reports.length?E(`${d.reports.length} dated documents · latest: ${latest.name}, ${dateText(latest.date)}`):'No reports added')}`, 'Home');
    },
    'S-15': recordEditor,
    'S-02': () => footer(`<p class="eyebrow">Caregiver task · T3</p><h1 class="page-title">Profile & dependents</h1><p class="lead">Confirm whose records you are viewing before preparing a share.</p>${profiles.map(p=>`<button class="profile-option ${s.profile===p.id?'selected':''}" data-profile="${p.id}" aria-pressed="${s.profile===p.id}"><strong>${E(p.full)}</strong><span>${p.role} · ${p.relationship}${s.profile===p.id?' · Active profile':''}</span></button>`).join('')}${banner('Caregiver-prepared shares require the patient’s explicit approval before a code is created.','warning')}<div class="footer-actions">${button('Prepare share for '+E(profile().name),'caregiver-share')}${button('Language & accessibility','accessibility','secondary')}</div>`, 'Profile'),
    'S-03': () => footer(`<p class="eyebrow">Controlled access</p><h1 class="page-title">Share records</h1><p class="lead">Send only the medical information needed for this consultation.</p>${card('Create a temporary share',`<p>Choose records, review them and set a clear expiry before creating a code.</p><div class="spacer"></div>${button('New Temporary Share','start-share')}`)}${card('Manage access',`<div class="stack"><button class="link" data-go="S-07">Active shares (${activeShares().length})</button><button class="link" data-go="S-09">Access history</button></div>`)}${banner('Doctor access is read-only. You can stop an active share at any time.')}`, 'Share'),
    'S-04': () => {
      if(s.scenario==='loading')return footer(`${step(1)}<h1 class="page-title">Choose What to Share</h1>${[1,2,3,4].map(()=>`<div class="card"><div class="skeleton" style="width:62%"></div><div class="skeleton" style="width:90%"></div></div>`).join('')}`,'Share');
      if(s.scenario==='error')return footer(empty('!','Records could not load','Your selection was kept. Check your connection and try again.',button('Try again','reset-scenario')),'Share');
      if(s.scenario==='empty')return footer(empty('＋','No records yet','Add health details before creating a share.',`<button class="button" data-go="S-15">Add records</button>`),'Share');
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
      if(!sh||s.doctorVerifiedCode!==sh.code||sh.revoked||new Date(sh.expires)<=new Date())return contents['S-11']();
      const d=sh.records;
      const chosen=id=>sh.selected.includes(id);
      const list = items => items.length?items.map(x=>`<div class="record"><strong>${E(x.name)}</strong><span class="record-sub">${E(x.detail||'No details added')}</span></div>`).join('<div class="hr"></div>'):'<p>Not recorded. Ask the patient to confirm.</p>';
      return `<main class="content"><p class="eyebrow">Doctor view · read only</p><h1 class="page-title">Patient Summary</h1><div class="row" style="margin-bottom:16px"><span class="pill">${E(sh.patient)}</span><span class="pill warning">${remaining(sh.expires)} access left</span></div>${banner('This summary contains only patient-approved records. Verify clinical decisions against original sources.')}${chosen('allergies')?card('Allergies & reactions',list(d.allergies)):''}${chosen('summary')?card('Current conditions',list(d.conditions)):''}${chosen('medicines')?card(`Current medicines (${d.medicines.length})`,list(d.medicines)):''}${chosen('past')?card('Past medicines · stopped',list(d.past)):''}${d.reports.map(r=>card('Selected report',`<span class="record-tag">${E(r.source||'Patient entered')}</span><p><strong>${E(r.name)}</strong></p><p>${E(dateText(r.date))}</p>${r.detail?`<p>${E(r.detail)}</p>`:''}<div class="spacer"></div><button class="button secondary" data-open-report="${E(r.id)}">Open Original Report</button>`)).join('')}<div class="footer-actions">${button('Enter another code','retry-code','text')}</div>${demo()}</main>`;
    },
    'S-13': () => {const sh=currentShare();const r=sh?.records?.reports.find(x=>x.id===s.report);if(!sh||s.doctorVerifiedCode!==sh.code||sh.revoked||new Date(sh.expires)<=new Date()||!r)return contents['S-11']();const safeFile=/^data:(application\/pdf|image\/png|image\/jpeg);base64,/.test(r.fileData||''),safePath=/^assets\/demo_reports\/[a-z0-9_-]+\.pdf$/.test(r.filePath||''),url=safeFile?r.fileData:safePath?r.filePath:'';const preview=`<p>${E(r.detail||'No report summary added.')}</p>${url?`<div class="spacer"></div><a class="button secondary" href="${E(url)}" target="_blank" rel="noopener">Open sample document</a>`:'<p class="small">No file is attached to this report.</p>'}`;return `<main class="content"><p class="eyebrow">Original source</p><h1 class="page-title">${E(r.name)}</h1>${banner('Sample record for this academic demo. Confirm clinical decisions against original sources.','warning')}${card('Report details',`<p><strong>Date:</strong> ${E(dateText(r.date))}</p><p><strong>Source:</strong> ${E(r.source||'Patient entered')}</p><p><strong>Patient:</strong> ${E(sh.patient)}</p>`)}${card('Sample preview',preview)}${button('Back to patient summary','summary','secondary')}${demo()}</main>`;},
    'S-14': () => footer(`<p class="eyebrow">Personal preferences</p><h1 class="page-title">Language & Accessibility</h1><p class="lead">Choose a comfortable reading size and language.</p>${card('Text size',`<div class="range"><button data-text-size="normal" class="${!s.largeText?'selected':''}">Standard</button><button data-text-size="large" class="${s.largeText?'selected':''}">Larger text</button></div><p style="margin-top:10px">Changes apply immediately to the app.</p>`)}${card('Language',`<div class="range"><button data-language="en" class="${s.language==='en'?'selected':''}">English</button><button data-language="ur" class="${s.language==='ur'?'selected':''}">اردو</button></div><p style="margin-top:10px">${s.language==='ur'?'صحت کا خلاصہ · ریکارڈ شیئر کریں':'Health summary · Share records'}</p>`)}${banner('Controls have visible labels, keyboard focus and large touch targets.')}${button('Back to Home','home','secondary')}`,'Profile')
  };
  const backs={'S-02':'S-01','S-03':'S-01','S-04':'S-03','S-05':'S-04','S-06':'S-05','S-07':'S-03','S-08':'S-07','S-09':'S-07','S-10':'S-01','S-11':'S-10','S-12':'S-10','S-13':'S-12','S-14':'S-01','S-15':'S-01'};
  const titles={'S-01':'Home','S-02':'Profile & Dependents','S-03':'Share','S-04':'Choose What to Share','S-05':'Review Before Sharing','S-06':'Share Code / QR','S-07':'Active Shares','S-08':'Revoke Access','S-09':'Access History','S-10':'Doctor: Enter Code','S-11':'Expired / Invalid Code','S-12':'Doctor: Patient Summary','S-13':'Open Original Report','S-14':'Language & Accessibility','S-15':'My Health Records'};
  // Urdu presentation dictionary. Storage, identifiers and user-entered values are not changed.
  const urdu = {
  "go back": "واپس جائیں",
  "main navigation": "مرکزی نیویگیشن",
  "home": "ہوم",
  "profile": "پروفائل",
  "shares": "شیئرز",
  "share": "شیئر کریں",
  "edit ›": "ترمیم کریں ›",
  "edit": "ترمیم کریں",
  "delete": "حذف کریں",
  "sharing step": "شیئر کرنے کا مرحلہ",
  "of 3": "از 3",
  "demo scenarios": "ڈیمو کی حالتیں",
  "normal": "عام",
  "empty": "خالی",
  "loading": "لوڈ ہو رہا ہے",
  "server error": "سرور میں خرابی",
  "offline": "انٹرنیٹ دستیاب نہیں",
  "health summary": "صحت کا خلاصہ",
  "current medicines": "موجودہ ادویات",
  "past medicines": "سابقہ ادویات",
  "allergies & reactions": "الرجی اور ردعمل",
  "conditions": "طبی کیفیات",
  "reports & prescriptions": "رپورٹس اور نسخے",
  "date not recorded": "تاریخ درج نہیں",
  "patient entered": "مریض کی درج کردہ",
  "no details added": "تفصیلات درج نہیں",
  "edit report": "رپورٹ میں ترمیم کریں",
  "add report": "رپورٹ شامل کریں",
  "edit record": "ریکارڈ میں ترمیم کریں",
  "add record": "ریکارڈ شامل کریں",
  "report title": "رپورٹ کا عنوان",
  "medicine name": "دوا کا نام",
  "condition name": "طبی کیفیت کا نام",
  "allergy name": "الرجی کا نام",
  "e.g. penicillin": "مثلاً Penicillin",
  "e.g. metformin": "مثلاً Metformin",
  "enter a clear name": "واضح نام درج کریں",
  "report date": "رپورٹ کی تاریخ",
  "source": "ذریعہ",
  "e.g. city lab": "مثلاً City Lab",
  "report summary": "رپورٹ کا خلاصہ",
  "a short summary of this demo report": "اس نمونہ رپورٹ کا مختصر خلاصہ",
  "attach a sample pdf or image (optional, max 800 kb)": "نمونہ پی ڈی ایف یا تصویر منسلک کریں (اختیاری، زیادہ سے زیادہ 800 KB)",
  "stored in this browser for the demo.": "ڈیمو کے لیے اسی براؤزر میں محفوظ ہوگا۔",
  "an attachment is saved; choosing another replaces it.": "ایک فائل محفوظ ہے؛ دوسری منتخب کرنے سے وہ بدل جائے گی۔",
  "reaction, severity and source": "ردعمل، شدت اور ذریعہ",
  "dose and frequency": "خوراک اور استعمال کی تعداد",
  "dose and stop date": "خوراک اور بند کرنے کی تاریخ",
  "details and date": "تفصیلات اور تاریخ",
  "add clear details": "واضح تفصیلات شامل کریں",
  "save record": "ریکارڈ محفوظ کریں",
  "cancel": "منسوخ کریں",
  "continue": "جاری رکھیں",
  "patient records · demo data": "مریض کے ریکارڈ · نمونہ ڈیٹا",
  "my health records": "میرے طبی ریکارڈ",
  "viewing": "دیکھ رہے ہیں:",
  "add or edit sample records before sharing. changes stay in this browser.": "شیئر کرنے سے پہلے نمونہ ریکارڈ شامل کریں یا ترمیم کریں۔ تبدیلیاں اسی براؤزر میں محفوظ رہیں گی۔",
  "record categories": "ریکارڈ کی اقسام",
  "nothing recorded yet": "ابھی کچھ درج نہیں",
  "add a sample record to make this section visible in the patient summary.": "مریض کے خلاصے میں یہ حصہ دکھانے کے لیے نمونہ ریکارڈ شامل کریں۔",
  "back to home": "ہوم پر واپس جائیں",
  "doctor-ready health summary": "ڈاکٹر کے لیے صحت کا خلاصہ",
  "good day,": "السلام علیکم،",
  "keep your key health facts ready for your next appointment.": "اگلی ملاقات کے لیے اپنی اہم طبی معلومات تیار رکھیں۔",
  "active profile:": "فعال پروفائل:",
  "language & text size": "زبان اور متن کا سائز",
  "only records you select will be shared. every share has an expiry and can be revoked.": "صرف منتخب ریکارڈ شیئر ہوں گے۔ ہر شیئر کی مدت مقرر ہے اور رسائی واپس لی جا سکتی ہے۔",
  "start new share": "نیا شیئر شروع کریں",
  "doctor access demo": "ڈاکٹر کی رسائی کا ڈیمو",
  "tap a record card to add or edit sample information.": "نمونہ معلومات شامل کرنے یا ترمیم کرنے کے لیے ریکارڈ کارڈ دبائیں۔",
  "not recorded · status unknown": "درج نہیں · صورتحال نامعلوم",
  "no current medicines recorded": "موجودہ ادویات درج نہیں",
  "no conditions recorded": "طبی کیفیات درج نہیں",
  "no past medicines recorded": "سابقہ ادویات درج نہیں",
  "your records": "آپ کے ریکارڈ",
  "dated documents · latest:": "تاریخ والی دستاویزات · تازہ ترین:",
  "no reports added": "کوئی رپورٹ شامل نہیں",
  "active": "فعال",
  "caregiver task · t3": "نگہداشت کرنے والے کا کام · T3",
  "profile & dependents": "پروفائل اور زیر کفالت افراد",
  "confirm whose records you are viewing before preparing a share.": "شیئر تیار کرنے سے پہلے تصدیق کریں کہ آپ کس کے ریکارڈ دیکھ رہے ہیں۔",
  "patient": "مریض",
  "dependent": "زیر کفالت فرد",
  "self": "خود",
  "father": "والد",
  "active profile": "فعال پروفائل",
  "caregiver-prepared shares require the patient’s explicit approval before a code is created.": "نگہداشت کرنے والے کے تیار کردہ شیئر کے لیے کوڈ بنانے سے پہلے مریض کی واضح اجازت ضروری ہے۔",
  "prepare share for": "کے لیے شیئر تیار کریں:",
  "language & accessibility": "زبان اور رسائی کی سہولیات",
  "controlled access": "کنٹرول شدہ رسائی",
  "share records": "ریکارڈ شیئر کریں",
  "send only the medical information needed for this consultation.": "صرف اس مشاورت کے لیے ضروری طبی معلومات بھیجیں۔",
  "create a temporary share": "عارضی شیئر بنائیں",
  "choose records, review them and set a clear expiry before creating a code.": "کوڈ بنانے سے پہلے ریکارڈ منتخب کریں، جائزہ لیں اور مدت مقرر کریں۔",
  "new temporary share": "نیا عارضی شیئر",
  "manage access": "رسائی کا انتظام",
  "active shares": "فعال شیئرز",
  "access history": "رسائی کی تاریخ",
  "doctor access is read-only. you can stop an active share at any time.": "ڈاکٹر صرف ریکارڈ دیکھ سکتا ہے۔ آپ کسی بھی وقت رسائی ختم کر سکتے ہیں۔",
  "choose what to share": "شیئر کرنے کے لیے ریکارڈ منتخب کریں",
  "records could not load": "ریکارڈ لوڈ نہیں ہو سکے",
  "your selection was kept. check your connection and try again.": "آپ کا انتخاب محفوظ ہے۔ انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔",
  "try again": "دوبارہ کوشش کریں",
  "no records yet": "ابھی کوئی ریکارڈ نہیں",
  "add health details before creating a share.": "شیئر بنانے سے پہلے طبی تفصیلات شامل کریں۔",
  "add records": "ریکارڈ شامل کریں",
  "not recorded; this does not mean no known allergies": "درج نہیں؛ اس کا مطلب یہ نہیں کہ کوئی معلوم الرجی نہیں ہے",
  "conditions and key medical facts · patient entered": "طبی کیفیات اور اہم معلومات · مریض کی درج کردہ",
  "only medicines marked current": "صرف موجودہ ادویات",
  "stopped medicine; clearly labelled as past": "بند شدہ دوا؛ سابقہ کے طور پر نشان زد",
  "step 1 of 3 · select": "مرحلہ 1 از 3 · انتخاب",
  "the doctor will see only the items checked below.": "ڈاکٹر صرف نیچے منتخب کردہ معلومات دیکھ سکے گا۔",
  "choose individual files by name and date.": "نام اور تاریخ کے لحاظ سے فائلیں منتخب کریں۔",
  "continue to review": "جائزے کے لیے آگے بڑھیں",
  "step 2 of 3 · check": "مرحلہ 2 از 3 · جائزہ",
  "review before sharing": "شیئر کرنے سے پہلے جائزہ",
  "confirm the patient, selected records and expiry before creating access.": "رسائی دینے سے پہلے مریض، منتخب ریکارڈ اور مدت کی تصدیق کریں۔",
  "caregiver-prepared share": "نگہداشت کرنے والے کا تیار کردہ شیئر",
  "patient-prepared share": "مریض کا تیار کردہ شیئر",
  "recipient": "وصول کنندہ",
  "doctor or clinic name": "ڈاکٹر یا کلینک کا نام",
  "shown to the patient in active shares.": "فعال شیئرز میں مریض کو دکھایا جائے گا۔",
  "selected records": "منتخب ریکارڈ",
  "access duration": "رسائی کی مدت",
  "1 hour": "1 گھنٹہ",
  "24 hours": "24 گھنٹے",
  "72 hours": "72 گھنٹے",
  "expires:": "مدت ختم ہوگی:",
  "patient has approved this share": "مریض نے اس شیئر کی اجازت دی ہے",
  "i approve this share": "میں اس شیئر کی اجازت دیتا/دیتی ہوں",
  "confirm this with the patient before continuing.": "آگے بڑھنے سے پہلے مریض سے تصدیق کریں۔",
  "nothing is shared until you create the code.": "کوڈ بنانے سے پہلے کچھ شیئر نہیں ہوگا۔",
  "create temporary code": "عارضی کوڈ بنائیں",
  "step 3 of 3 · complete": "مرحلہ 3 از 3 · مکمل",
  "temporary access is ready": "عارضی رسائی تیار ہے",
  "shared successfully. the doctor can view selected records only.": "کامیابی سے شیئر ہو گیا۔ ڈاکٹر صرف منتخب ریکارڈ دیکھ سکتا ہے۔",
  "give this code to the doctor": "یہ کوڈ ڈاکٹر کو دیں",
  "access code": "رسائی کا کوڈ",
  "qr code containing access code": "رسائی کا کوڈ رکھنے والا QR کوڈ",
  "scanning this qr reveals the same code. enter it in doctor access on this demo device.": "QR اسکین کرنے سے یہی کوڈ ملے گا۔ اس ڈیمو ڈیوائس پر ڈاکٹر کی رسائی میں درج کریں۔",
  "copy code": "کوڈ کاپی کریں",
  "manage active share": "فعال شیئر کا انتظام",
  "done · back to home": "مکمل · ہوم پر واپس جائیں",
  "control who can view records": "ریکارڈ دیکھنے والوں کی رسائی کنٹرول کریں",
  "revoke access whenever you need to.": "جب چاہیں رسائی واپس لیں۔",
  "shares could not load": "شیئرز لوڈ نہیں ہو سکے",
  "check your connection and try again.": "انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔",
  "remaining": "باقی",
  "selected items": "منتخب ریکارڈ",
  "expires": "مدت ختم ہوگی",
  "revoke access": "رسائی ختم کریں",
  "no active shares": "کوئی فعال شیئر نہیں",
  "no one currently has access to these records.": "فی الحال کسی کو ان ریکارڈ تک رسائی نہیں ہے۔",
  "view access history": "رسائی کی تاریخ دیکھیں",
  "safety confirmation": "حفاظتی تصدیق",
  "this will stop the doctor from opening the records with this code.": "اس سے ڈاکٹر اس کوڈ کے ذریعے ریکارڈ نہیں کھول سکے گا۔",
  "access to remove": "ختم کی جانے والی رسائی",
  "code": "کوڈ",
  "revoke this access": "یہ رسائی ختم کریں",
  "keep sharing": "شیئر جاری رکھیں",
  "your record of access": "آپ کا رسائی ریکارڈ",
  "see when a code was created, viewed or revoked.": "دیکھیں کوڈ کب بنایا، استعمال یا منسوخ کیا گیا۔",
  "all": "سب",
  "created": "بنایا گیا",
  "viewed": "دیکھا گیا",
  "revoked": "منسوخ کیا گیا",
  "no activity to show": "دکھانے کے لیے کوئی سرگرمی نہیں",
  "sharing and access events will appear here.": "شیئر اور رسائی کی سرگرمیاں یہاں دکھائی دیں گی۔",
  "doctor task · t2": "ڈاکٹر کا کام · T2",
  "enter patient access code": "مریض کا رسائی کوڈ درج کریں",
  "use the temporary code provided by the patient. no medical information appears until it is valid.": "مریض کا دیا ہوا عارضی کوڈ استعمال کریں۔ درست کوڈ کے بغیر طبی معلومات ظاہر نہیں ہوں گی۔",
  "read-only access · valid only until its displayed expiry.": "صرف دیکھنے کی رسائی · دکھائی گئی مدت تک مؤثر۔",
  "six-character code": "چھ حروف یا اعداد کا کوڈ",
  "e.g. 7k4-p9q": "مثلاً 7K4-P9Q",
  "enter letters and numbers; the dash is optional.": "حروف اور اعداد درج کریں؛ ڈیش اختیاری ہے۔",
  "open patient summary": "مریض کا خلاصہ کھولیں",
  "return to patient home": "مریض کے ہوم پر واپس جائیں",
  "code unavailable": "کوڈ دستیاب نہیں",
  "the code is invalid, expired or revoked. no patient information has been shown.": "کوڈ غلط، زائد المیعاد یا منسوخ ہے۔ مریض کی کوئی معلومات نہیں دکھائی گئیں۔",
  "try another code": "دوسرا کوڈ آزمائیں",
  "return to home": "ہوم پر واپس جائیں",
  "patient summary": "مریض کا خلاصہ",
  "summary could not load": "خلاصہ لوڈ نہیں ہو سکا",
  "your code was kept. try again or ask the patient for a new share.": "کوڈ محفوظ ہے۔ دوبارہ کوشش کریں یا مریض سے نیا شیئر لیں۔",
  "no shared records": "کوئی شیئر شدہ ریکارڈ نہیں",
  "the patient has not selected any information for this code.": "مریض نے اس کوڈ کے لیے کوئی معلومات منتخب نہیں کیں۔",
  "enter another code": "دوسرا کوڈ درج کریں",
  "not recorded. ask the patient to confirm.": "درج نہیں۔ مریض سے تصدیق کریں۔",
  "doctor view · read only": "ڈاکٹر کا منظر · صرف دیکھنے کے لیے",
  "access left": "رسائی باقی",
  "this summary contains only patient-approved records. verify clinical decisions against original sources.": "اس خلاصے میں صرف مریض کے منظور شدہ ریکارڈ ہیں۔ طبی فیصلوں کے لیے اصل ذرائع سے تصدیق کریں۔",
  "current conditions": "موجودہ طبی کیفیات",
  "past medicines · stopped": "سابقہ ادویات · بند شدہ",
  "selected report": "منتخب رپورٹ",
  "open original report": "اصل رپورٹ کھولیں",
  "original source": "اصل ذریعہ",
  "no report summary added.": "رپورٹ کا خلاصہ شامل نہیں۔",
  "open sample document": "نمونہ دستاویز کھولیں",
  "no file is attached to this report.": "اس رپورٹ کے ساتھ کوئی فائل منسلک نہیں۔",
  "sample record for this academic demo. confirm clinical decisions against original sources.": "تعلیمی ڈیمو کا نمونہ ریکارڈ۔ طبی فیصلوں کے لیے اصل ذرائع سے تصدیق کریں۔",
  "report details": "رپورٹ کی تفصیلات",
  "date:": "تاریخ:",
  "source:": "ذریعہ:",
  "patient:": "مریض:",
  "sample preview": "نمونے کا پیش منظر",
  "back to patient summary": "مریض کے خلاصے پر واپس جائیں",
  "personal preferences": "ذاتی ترجیحات",
  "choose a comfortable reading size and language.": "پڑھنے کے لیے مناسب متن کا سائز اور زبان منتخب کریں۔",
  "text size": "متن کا سائز",
  "standard": "معیاری",
  "larger text": "بڑا متن",
  "changes apply immediately to the app.": "تبدیلیاں فوراً پوری ایپ پر لاگو ہوتی ہیں۔",
  "language": "زبان",
  "controls have visible labels, keyboard focus and large touch targets.": "کنٹرولز کے واضح لیبل، کی بورڈ فوکس اور بڑے ٹچ ایریا ہیں۔",
  "share code / qr": "شیئر کوڈ / QR",
  "doctor: enter code": "ڈاکٹر: کوڈ درج کریں",
  "expired / invalid code": "زائد المیعاد / غلط کوڈ",
  "doctor: patient summary": "ڈاکٹر: مریض کا خلاصہ",
  "aa · language": "Aa · زبان",
  "read only": "صرف دیکھنے کے لیے",
  "no internet · locally saved information remains available": "انٹرنیٹ نہیں · مقامی طور پر محفوظ معلومات دستیاب ہیں",
  "record deleted from this browser. existing shares keep their original snapshot.": "ریکارڈ اس براؤزر سے حذف ہو گیا۔ موجودہ شیئرز میں اصل منظور شدہ معلومات برقرار ہیں۔",
  "choose at least one record before continuing.": "آگے بڑھنے سے پہلے کم از کم ایک ریکارڈ منتخب کریں۔",
  "enter the doctor or clinic name.": "ڈاکٹر یا کلینک کا نام درج کریں۔",
  "confirm patient approval before creating a code.": "کوڈ بنانے سے پہلے مریض کی اجازت کی تصدیق کریں۔",
  "code copied. share it only with your doctor.": "کوڈ کاپی ہو گیا۔ صرف اپنے ڈاکٹر کے ساتھ شیئر کریں۔",
  "select and copy the code shown above.": "اوپر دکھایا گیا کوڈ منتخب کر کے کاپی کریں۔",
  "access revoked. this code no longer opens records.": "رسائی ختم ہو گئی۔ یہ کوڈ اب ریکارڈ نہیں کھول سکتا۔",
  "enter the six letters and numbers from the patient’s code.": "مریض کے کوڈ کے چھ حروف اور اعداد درج کریں۔",
  "delete this record?": "یہ ریکارڈ حذف کریں؟",
  "remove": "حذف کریں:",
  "this record": "یہ ریکارڈ",
  "from this browser? existing shares keep the details that were approved when created.": "اس براؤزر سے؟ موجودہ شیئرز میں پہلے سے منظور شدہ تفصیلات برقرار رہیں گی۔",
  "enter a name and the requested details before saving.": "محفوظ کرنے سے پہلے نام اور مطلوبہ تفصیلات درج کریں۔",
  "choose the report date before saving.": "محفوظ کرنے سے پہلے رپورٹ کی تاریخ منتخب کریں۔",
  "choose a pdf, png or jpeg under 800 kb.": "800 KB سے کم کی PDF، PNG یا JPEG فائل منتخب کریں۔",
  "the attachment could not be read. try another file.": "منسلک فائل نہیں پڑھی جا سکی۔ دوسری فائل آزمائیں۔",
  "this browser has no space for another attachment. try a smaller file or remove an unused sample record.": "براؤزر میں دوسری فائل کی گنجائش نہیں۔ چھوٹی فائل آزمائیں یا غیر استعمال شدہ نمونہ ریکارڈ ہٹا دیں۔",
  "record saved. review what is selected before sharing.": "ریکارڈ محفوظ ہو گیا۔ شیئر کرنے سے پہلے منتخب معلومات کا جائزہ لیں۔",
  "uploaded report": "اپ لوڈ شدہ رپورٹ",
  "uploaded document": "اپ لوڈ شدہ دستاویز",
  "patient reported": "مریض کی بتائی ہوئی",
  "moderate": "درمیانی شدت",
  "rash": "جلد پر دانے",
  "recorded": "درج ہوا",
  "current": "موجودہ",
  "past medicine": "سابقہ دوا",
  "stopped": "بند ہوئی",
  "type 2 diabetes": "ٹائپ 2 ذیابیطس",
  "hypertension": "بلند فشار خون",
  "osteoarthritis": "جوڑوں کی بیماری",
  "hba1c laboratory report": "HbA1c لیبارٹری رپورٹ",
  "lipid profile": "چکنائیوں کی جانچ",
  "chest x-ray report": "سینے کی ایکسرے رپورٹ",
  "prescription summary": "نسخے کا خلاصہ",
  "blood pressure log": "بلڈ پریشر کا ریکارڈ",
  "knee x-ray report": "گھٹنے کی ایکسرے رپورٹ",
  "clinic visit note": "کلینک کی ملاقات کا نوٹ",
  "sample hba1c result: 7.1%.": "نمونہ HbA1c نتیجہ: 7.1%۔",
  "sample total cholesterol result: 181 mg/dl.": "نمونہ کل کولیسٹرول نتیجہ: 181 mg/dL۔",
  "sample report: no acute finding recorded.": "نمونہ رپورٹ: کوئی فوری مسئلہ درج نہیں۔",
  "sample list of medicines and doses.": "ادویات اور خوراک کی نمونہ فہرست۔",
  "sample recorded reading: 132/82 mmhg.": "نمونہ درج شدہ ریڈنگ: 132/82 mmHg۔",
  "sample report: degenerative changes noted.": "نمونہ رپورٹ: تنزلی کی تبدیلیاں درج ہیں۔",
  "sample current medicines and doses.": "موجودہ ادویات اور خوراک کا نمونہ۔",
  "sample follow-up visit note.": "فالو اپ ملاقات کا نمونہ نوٹ۔",
  "twice daily": "دن میں دو بار",
  "daily": "روزانہ",
  "as needed": "ضرورت کے مطابق"
};
  const escapeRegex = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const urduPattern = new RegExp('(?<![A-Za-z])(?:' + Object.keys(urdu).sort((a,b)=>b.length-a.length).map(escapeRegex).join('|') + ')(?![A-Za-z])','gi');
  function translateText(text){
    return text.replace(urduPattern, match => urdu[match.toLowerCase()] || match)
      .replace(/(\d+) h (\d+) min/g,'$1 گھنٹے $2 منٹ').replace(/(\d+) min/g,'$1 منٹ');
  }
  function applyPreferences(){
    if(!document.documentElement) return;
    const ur = s.language === 'ur';
    document.documentElement.lang = ur ? 'ur' : 'en';
    document.documentElement.dir = ur ? 'rtl' : 'ltr';
    document.documentElement.classList.toggle('healthkey-large', !!s.largeText);
    if(!ur) return;
    const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    let node;
    while((node = walker.nextNode())) {
      if(!node.parentElement.closest('textarea,script,style,svg,.code')) node.nodeValue = translateText(node.nodeValue);
    }
    page.querySelectorAll('[aria-label],[placeholder]').forEach(el=>{
      for(const attr of ['aria-label','placeholder']) if(el.hasAttribute(attr)) el.setAttribute(attr,translateText(el.getAttribute(attr)));
    });
    document.title = translateText(document.title);
  }
  function render(){
    if(!contents[route]) route='S-01';
    const special=['S-10','S-11','S-12','S-13'].includes(route);
    const top=route==='S-01'?`<header class="topbar"><span class="brand">HealthKey</span><span style="flex:1"></span><button class="topbar-action" data-go="S-14">Aa · Language</button></header>`:header(route,titles[route],backs[route],route==='S-12'?'<span class="pill">READ ONLY</span>':'');
    page.innerHTML=`<div class="shell ${s.largeText?'large-text':''}">${s.scenario==='offline'?'<div class="offline-top">No internet · locally saved information remains available</div>':''}${top}${contents[route]()}${s.toast?`<div class="toast" role="status">${E(s.toast)}</div>`:''}${s.dialog?`<div class="dialog-backdrop"><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title"><h2 id="dialog-title">${E(s.dialog.title)}</h2><p>${E(s.dialog.body)}</p><div class="button-row">${button('Cancel','dialog-close','secondary')}${button('Continue',s.dialog.action)}</div></div></div>`:''}</div>`;
    document.title=`${titles[route]} | HealthKey`;
    applyPreferences();
  }
  function act(action){
    if(action==='home')return go('S-01');if(action==='start-share'){set({caregiver:s.profile==='father',approved:false,selectionError:''},false);return go('S-04')}
    if(action==='add-record')return set({editorOpen:true,editorIndex:null,editorError:''});
    if(action==='cancel-record')return set({editorOpen:false,editorIndex:null,editorError:''});
    if(action==='delete-record-confirm'){
      const items=recordsFor(s.profile)[s.editorCategory],removed=items[s.pendingDeleteIndex];
      if(removed){items.splice(s.pendingDeleteIndex,1);if(s.editorCategory==='reports')s.selected=s.selected.filter(id=>id!==removed.id)}
      set({dialog:null,pendingDeleteIndex:null,editorOpen:false,editorIndex:null});return toast('Record deleted from this browser. Existing shares keep their original snapshot.');
    }
    if(action==='caregiver-share'){set({caregiver:true,approved:false},false);return go('S-04')}
    if(action==='doctor-view'){
      ensureDoctorDemo();
      const active=activeShares()[0];
      set({doctorCode:active?.code||'',codeError:''},false);
      return go('S-10');
    }
    if(action==='accessibility')return go('S-14');
    if(action==='review'){if(!s.selected.length){set({selectionError:'Choose at least one record before continuing.'});return}set({selectionError:''},false);return go('S-05')}
    if(action==='create-share'){
      if(!s.recipient.trim())return set({selectionError:'Enter the doctor or clinic name.'});
      if(!s.approved)return set({selectionError:'Confirm patient approval before creating a code.'});
      const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let raw='';const random=new Uint8Array(6);crypto.getRandomValues(random);random.forEach(v=>raw+=chars[v%chars.length]);const code=raw.slice(0,3)+'-'+raw.slice(3);
      const share={code,patient:profile().full,profile:s.profile,recipient:s.recipient.trim(),selected:[...s.selected],records:snapshotFor(s.profile,s.selected),created:new Date().toISOString(),expires:new Date(Date.now()+s.duration*3600000).toISOString(),revoked:false};
      s.shares.push(share);s.history.push({action:'created',code,recipient:share.recipient,at:clock()});set({approved:false,selectionError:'',viewedShare:code},false);return go('S-06');
    }
    if(action==='copy-code'){const c=s.shares.find(x=>x.code===s.viewedShare)?.code;if(c&&navigator.clipboard)navigator.clipboard.writeText(c).then(()=>toast('Code copied. Share it only with your doctor.'),()=>toast('Select and copy the code shown above.'));return}
    if(action==='active-shares')return go('S-07');if(action==='history')return go('S-09');
    if(action==='confirm-revoke'){const sh=s.shares.find(x=>x.code===s.viewedShare);if(sh){sh.revoked=true;s.history.push({action:'revoked',code:sh.code,recipient:sh.recipient,at:clock()});persist()}go('S-07');return toast('Access revoked. This code no longer opens records.')}
    if(action==='verify-code'){
      const code=s.doctorCode.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==6)return set({codeError:'Enter the six letters and numbers from the patient’s code.'});
      const sh=s.shares.find(x=>x.code.replace('-','')===code);if(!sh||sh.revoked||new Date(sh.expires)<=new Date())return go('S-11');
      s.viewedShare=sh.code;s.doctorVerifiedCode=sh.code;s.history.push({action:'viewed',code:sh.code,recipient:sh.recipient,at:clock()});set({codeError:''},false);return go('S-12');
    }
    if(action==='retry-code'){set({doctorCode:'',codeError:'',doctorVerifiedCode:null},false);return go('S-10')}
    if(action==='open-report'){const sh=currentShare();s.report=sh?.records?.reports[0]?.id||'r1';persist();return go('S-13')}
    if(action==='summary')return go('S-12');if(action==='reset-scenario')return set({scenario:'normal'});
    if(action==='dialog-close')return set({dialog:null});
  }
  page.addEventListener('click',e=>{
    const goTarget=e.target.closest('[data-go]');if(goTarget){go(goTarget.dataset.go);return}
    const action=e.target.closest('[data-action]');if(action){act(action.dataset.action);return}
    const category=e.target.closest('[data-edit-category]');if(category){set({editorCategory:category.dataset.editCategory,editorOpen:false,editorIndex:null,editorError:''},false);return go('S-15')}
    const edit=e.target.closest('[data-edit-index]');if(edit){set({editorIndex:Number(edit.dataset.editIndex),editorOpen:true,editorError:''});return}
    const del=e.target.closest('[data-delete-index]');if(del){const item=recordsFor(s.profile)[s.editorCategory][Number(del.dataset.deleteIndex)];set({pendingDeleteIndex:Number(del.dataset.deleteIndex),dialog:{title:'Delete this record?',body:`Remove ${item?.name||'this record'} from this browser? Existing shares keep the details that were approved when created.`,action:'delete-record-confirm'}});return}
    const report=e.target.closest('[data-open-report]');if(report){s.report=report.dataset.openReport;persist();go('S-13');return}
    const prof=e.target.closest('[data-profile]');if(prof){const id=prof.dataset.profile,first=recordsFor(id).reports[0]?.id;set({profile:id,caregiver:id==='father',selected:['summary','medicines','allergies',first].filter(Boolean),approved:false});return}
    const dur=e.target.closest('[data-duration]');if(dur){set({duration:Number(dur.dataset.duration)});return}
    const rv=e.target.closest('[data-revoke]');if(rv){set({viewedShare:rv.dataset.revoke},false);go('S-08');return}
    const fil=e.target.closest('[data-filter]');if(fil){set({historyFilter:fil.dataset.filter});return}
    const sz=e.target.closest('[data-text-size]');if(sz){set({largeText:sz.dataset.textSize==='large'});return}
    const lang=e.target.closest('[data-language]');if(lang){set({language:lang.dataset.language});return}
    const sc=e.target.closest('[data-scenario]');if(sc){set({scenario:sc.dataset.scenario});return}
  });
  page.addEventListener('change',e=>{const t=e.target;if(t.dataset.select){const a=new Set(s.selected);t.checked?a.add(t.dataset.select):a.delete(t.dataset.select);set({selected:[...a],selectionError:''});}if(t.dataset.approve!==undefined)set({approved:t.checked,selectionError:''});});
  page.addEventListener('input',e=>{const t=e.target;if(t.name==='recipient'){s.recipient=t.value;persist()}if(t.name==='code'){s.doctorCode=t.value.toUpperCase();s.codeError='';persist();}});
  page.addEventListener('submit',async e=>{
    if(e.target.id!=='record-form')return;
    e.preventDefault();
    const form=e.target,field=name=>form.elements.namedItem(name),category=s.editorCategory;
    const name=field('name').value.trim(),detail=field('detail').value.trim();
    if(!name || (category!=='reports'&&!detail)){set({editorError:'Enter a name and the requested details before saving.'});return}
    const items=recordsFor(s.profile)[category],old=s.editorIndex===null?null:items[s.editorIndex];
    let item=category==='reports'?{id:old?.id||`r-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name,date:field('date').value,source:field('source').value.trim()||'Patient entered',detail,fileData:old?.fileData||'',fileName:old?.fileName||'',filePath:old?.filePath||''}:{name,detail};
    if(category==='reports'){
      if(!item.date){set({editorError:'Choose the report date before saving.'});return}
      const file=field('file').files[0];
      if(file){
        if(!['application/pdf','image/png','image/jpeg'].includes(file.type)||file.size>800*1024){set({editorError:'Choose a PDF, PNG or JPEG under 800 KB.'});return}
        try{item.fileData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('File read failed'));reader.readAsDataURL(file)});item.fileName=file.name}catch{set({editorError:'The attachment could not be read. Try another file.'});return}
      }
    }
    const previousItems=copy(items),previousSelected=[...s.selected];
    if(old)items[s.editorIndex]=item;else items.push(item);
    if(category==='reports'&&!s.selected.includes(item.id))s.selected.push(item.id);
    if(!persist()){
      s.records[s.profile][category]=previousItems;
      s.selected=previousSelected;
      set({editorError:'This browser has no space for another attachment. Try a smaller file or remove an unused sample record.'});
      return;
    }
    set({editorOpen:false,editorIndex:null,editorError:''});
    toast('Record saved. Review what is selected before sharing.');
  });
  window.addEventListener('hashchange',()=>{const next=(location.hash.match(/S-\d\d/)||[])[0];if(next&&next!==route){route=next;render()}});
  render();
})();

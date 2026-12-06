const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const listeners = {};
const saved = new Map();
const page = {
  innerHTML: '',
  addEventListener(type, fn) { listeners[type] = fn; }
};
const location = { hash: '#S-01', search: '' };
const ctx = {
  document: { getElementById() { return page; }, title: '' },
  window: { scrollTo() {}, addEventListener() {} },
  location,
  localStorage: {
    getItem(key) { return saved.get(key) || null; },
    setItem(key, value) { saved.set(key, value); }
  },
  crypto: { getRandomValues(arr) { arr.forEach((_, i) => { arr[i] = i + 17; }); return arr; } },
  qrcode() { return { addData() {}, make() {}, createSvgTag() { return '<svg></svg>'; } }; },
  navigator: {},
  setTimeout() {},
  console
};
vm.runInNewContext(fs.readFileSync('app.js', 'utf8'), ctx);

const trigger = (type, dataset, extra = {}) => {
  const target = {
    dataset,
    ...extra,
    closest(selector) {
      const key = selector.slice(6, -1);
      return Object.hasOwn(dataset, key) ? { dataset } : null;
    }
  };
  listeners[type]({ target });
};
const click = (key, value) => trigger('click', { [key]: value });
const state = () => JSON.parse(saved.get('healthkey-phase4-v1'));

click('action', 'doctor-view');
assert.equal(state().shares[0].code, '7K4-P9Q');
trigger('input', {}, { name: 'code', value: '7K4-P9Q' });
click('action', 'verify-code');
assert(page.innerHTML.includes('Ayesha Malik'));
assert(page.innerHTML.includes('HbA1c laboratory report'));
click('go', 'S-01');

click('go', 'S-02');
click('profile', 'father');
click('go', 'S-01');
assert(page.innerHTML.includes('Active profile: Rashid Malik'));
assert(page.innerHTML.includes('Osteoarthritis'));
assert(page.innerHTML.includes('Not recorded'));
assert(!page.innerHTML.includes('Metformin'));

click('action', 'start-share');
assert(page.innerHTML.includes('Current medicines (2)'));
assert(page.innerHTML.includes('Blood pressure log'));
assert(!page.innerHTML.includes('HbA1c laboratory report'));
click('action', 'review');
assert(page.innerHTML.includes('Caregiver-prepared share'));
click('action', 'create-share');
assert(page.innerHTML.includes('Confirm patient approval'));
trigger('change', { approve: '' }, { checked: true });
click('action', 'create-share');
const share = state().shares.find(x => x.profile === 'father');
assert.equal(share.profile, 'father');
assert.equal(share.patient, 'Rashid Malik');

click('go', 'S-10');
trigger('input', {}, { name: 'code', value: share.code });
click('action', 'verify-code');
assert(page.innerHTML.includes('Rashid Malik'));
assert(page.innerHTML.includes('Osteoarthritis'));
assert(page.innerHTML.includes('Current medicines (2)'));
assert(page.innerHTML.includes('Blood pressure log'));
assert(!page.innerHTML.includes('Metformin'));
assert(!page.innerHTML.includes('HbA1c laboratory report'));
click('action', 'open-report');
assert(page.innerHTML.includes('Blood pressure log'));
assert(!page.innerHTML.includes('HbA1c: 7.1%'));

click('go', 'S-07');
click('revoke', share.code);
click('action', 'confirm-revoke');
click('go', 'S-10');
trigger('input', {}, { name: 'code', value: share.code });
click('action', 'verify-code');
assert(page.innerHTML.includes('Code unavailable'));
assert(!page.innerHTML.includes('Rashid Malik'));

console.log('PASS profile isolation, caregiver approval, doctor scope, report, revoke');


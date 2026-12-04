const fs = require('node:fs');
const path = require('node:path');
const qrcode = require('../vendor/qrcode-generator.js');

const qr = qrcode(0, 'M');
qr.addData('7K4-P9Q');
qr.make();
fs.mkdirSync(path.join(__dirname, '..', 'assets'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'demo_code_qr.svg'), qr.createSvgTag(4, 0));

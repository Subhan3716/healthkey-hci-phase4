(async () => {
  const page = figma.root.children.find(p => p.name === '01 Hi-Fi Screens');
  if (!page) throw new Error('Hi-Fi Screens page not found');
  await figma.loadFontAsync({ family: 'Inter', style: 'Bold' });
  const review = page.children.find(n => n.name === 'S-05 Review Before Sharing');
  const code = page.children.find(n => n.name === 'S-06 Share Code / QR');
  if (!review || !code) throw new Error('Review or code screen not found');

  const summaryText = review.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Summary (1), medicines'));
  if (summaryText) summaryText.characters = 'Summary · 3 medicines · allergy · report';

  const editButton = review.findOne(n => n.name === 'Button · Edit selected records');
  if (editButton) {
    editButton.name = 'Button · Edit';
    editButton.x = 260;
    editButton.y = 367;
    editButton.resize(70, 48);
    editButton.fills = [];
    const label = editButton.findOne(n => n.type === 'TEXT');
    label.characters = 'Edit';
    label.name = 'Edit label';
    label.y = 14;
    label.resize(42, 20);
  }
  const compactEdit = review.findOne(n => n.name === 'Button · Edit');
  if (compactEdit) {
    compactEdit.y = 367;
    compactEdit.resize(70, 48);
    compactEdit.fills = [];
    compactEdit.findOne(n => n.type === 'TEXT').y = 14;
  }

  const card = code.findOne(n => n.name === 'Give this code to the doctor card');
  card.resize(320, 256);
  const codeText = code.findOne(n => n.type === 'TEXT' && n.characters === '7K4-P9Q');
  codeText.y = 322;
  const expiry = code.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Expires 05 Dec'));
  expiry.y = 498;
  code.findOne(n => n.name === 'Button · Manage active share').y = 554;
  code.findOne(n => n.name === 'Button · Done · Back to Home').y = 623;

  if (!code.findOne(n => n.name === 'QR · demo access code 7K4-P9Q')) {
    const response = await fetch('https://raw.githubusercontent.com/Subhan3716/healthkey-hci-phase4/main/assets/demo_code_qr.svg');
    if (!response.ok) throw new Error(`QR asset fetch failed: ${response.status}`);
    const qr = figma.createNodeFromSvg(await response.text());
    qr.name = 'QR · demo access code 7K4-P9Q';
    qr.x = 132;
    qr.y = 381;
    qr.resize(96, 96);
    code.appendChild(qr);
  }
  console.log('PHASE4_FIGMA_PATCH_DONE');
})();

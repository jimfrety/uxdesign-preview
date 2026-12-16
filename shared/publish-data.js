/* Objective Keystone prototype — Publishing sample data & session store */
(function () {
  'use strict';

  const STORE_KEY = 'ks.publish.v1';

  const OUTPUT_FORMATS = [
    { id: 'snapshot', label: 'Snapshot', short: 'Snapshot', icon: 'photo_camera', desc: 'Freeze a point-in-time snapshot without rendering an output yet', groupOk: false },
    { id: 'printRgb', label: 'PDF (RGB)', short: 'PDF (RGB)', icon: 'print', desc: 'High-resolution RGB PDF for digital printing', groupOk: true },
    { id: 'printCmyk', label: 'PDF (CMYK)', short: 'PDF (CMYK)', icon: 'print', desc: 'Commercial press-ready CMYK PDF with bleed & crop marks', groupOk: true },
    { id: 'webPdf', label: 'PDF (Web)', short: 'PDF (Web)', icon: 'picture_as_pdf', desc: 'Screen-optimised interactive PDF with bookmarks & hyperlinks', groupOk: false },
    { id: 'word', label: 'Word', short: 'Word', icon: 'description', desc: 'Editable Microsoft Word (.docx) export', groupOk: false },
    { id: 'portal', label: 'Portal', short: 'Portal', icon: 'public', desc: 'Publish directly to the public Consultation Portal', groupOk: false },
    { id: 'html', label: 'HTML', short: 'HTML', icon: 'code', desc: 'Responsive standalone HTML package (HTML V2)', groupOk: false },
  ];

  const INCLUDE_OPTIONS = [
    { id: 'accessiblePdf', label: 'Accessible (PDF/UA)', group: 'format', desc: 'Tagged structure, alt text and reading order for screen readers', dynamicOnly: false, groupOk: true },
    { id: 'shellDocumentPreview', label: 'Dynamic document preview', group: 'format', desc: 'Render field tokens & conditional markers instead of resolved values', dynamicOnly: true, groupOk: false },
    { id: 'generateSnapshotCommentPoints', label: 'Generate snapshot comment points', group: 'format', desc: 'Create consultation comment anchors for Portal publishing', dynamicOnly: false, groupOk: false },
    { id: 'formOutputRequired', label: 'Form elements', group: 'elements', desc: 'Include interactive or printable embedded form fields', dynamicOnly: false, groupOk: true },
    { id: 'verificationsOutputRequired', label: 'Certificates', group: 'elements', desc: 'Append verification certificates for verified sections', dynamicOnly: false, groupOk: true },
    { id: 'hideVerificationsWatermark', label: 'Hide verifications watermark', group: 'elements', desc: 'Suppress draft/unverified watermark on certificate pages', dynamicOnly: false, groupOk: true, dependsOn: 'verificationsOutputRequired' },
    { id: 'reviewNotesOutputRequired', label: 'Review notes', group: 'elements', desc: 'Include internal reviewer notes in the published output', dynamicOnly: false, groupOk: true },
    { id: 'includeLatestChanges', label: 'Latest changes', group: 'elements', desc: 'Include uncommitted tracked edits in this publish', dynamicOnly: false, groupOk: true },
  ];

  const PROPOSAL_STATES = [
    { id: 'open', label: 'Open' },
    { id: 'ready', label: 'Ready' },
    { id: 'approved', label: 'Approved' },
    { id: 'scheduled', label: 'Scheduled' },
  ];

  const DOCUMENTS = [
    {
      id: 'pds',
      docId: '2749165',
      name: 'MyOrg Monthly Fact Sheet Foundation Document',
      path: '\\Root\\00. CAB Demo\\',
      version: '0.11',
      status: 'Draft',
      editorHref: 'editor.html',
      isDynamic: true,
      isKeyplan: false,
      dynamicSummary: { fields: 14, conditions: 3, dataViews: 1 },
      readiness: { trackedChanges: 3, openComments: 2, lockedItems: 0, unverified: 1 },
      savedStakeholders: [
        { id: 'var-bal', name: 'MyOrg Balanced Fund', org: 'MyOrg Investments Pty Ltd', kind: 'variant', personId: '10401' },
        { id: 'var-con', name: 'MyOrg Conservative Balanced Fund', org: 'MyOrg Investments Pty Ltd', kind: 'variant', personId: '10402' },
        { id: 'stk-1', name: 'Eleanor Vance', org: 'Environment Agency', kind: 'individual', personId: '10041' },
        { id: 'stk-2', name: 'Marcus Thorne', org: 'Historic England', kind: 'individual', personId: '10042' },
      ],
      sections: [
        {
          num: '1', title: 'About MyOrg Balanced Fund',
          oldText: 'The fund aims to provide steady capital growth over a minimum 5-year timeframe with an annual management fee of 0.88% pa and a buy/sell spread of 0.12% / 0.12%.',
          newText: 'The fund aims to provide steady capital growth above inflation over a minimum 5-year timeframe with a reduced annual management fee of 0.85% pa and a buy/sell spread of 0.10% / 0.10%.',
        },
        {
          num: '2', title: 'Key Fund Data & Performance',
          oldText: 'Fund size as at 31 October 2026: $398.4m. Quarterly distributions are paid in March, June, September and December. 1-year net return: 8.1%.',
          newText: 'Fund size as at 30 November 2026: $412.6m. Quarterly distributions are paid in March, June, September and December. 1-year net return: 8.6% (0.4% above benchmark).',
        },
        {
          num: '3', title: 'Fees, Costs & Risk Profile',
          oldText: 'Risk band 6 (High). Estimated negative annual returns: 4 in every 20 years. Performance fee hurdle: Benchmark + 1.0% pa.',
          newText: 'Risk band 6 (High). Estimated negative annual returns: 3 to 4 in every 20 years. Performance fee hurdle: Benchmark + 1.0% pa. Indirect cost ratio updated for FY26.',
        },
        {
          num: '4', title: 'Regulatory & Disclosure',
          oldText: 'Issued by MyOrg Funds Management Ltd (AFSL 234567). Product Disclosure Statement version 14.1.',
          newText: 'Issued by MyOrg Funds Management Ltd (AFSL 234567). Product Disclosure Statement version 14.2, incorporating RG 97 fee disclosure updates.',
        },
      ],
    },
    {
      id: 'dtp',
      docId: '9801592',
      name: 'Amendment C49arat',
      path: '\\Planning Scheme: arat - Ararat\\',
      version: '0.5',
      status: 'Draft',
      editorHref: 'editor-dtp.html',
      isDynamic: false,
      isKeyplan: false,
      dynamicSummary: { fields: 0, conditions: 0, dataViews: 0 },
      readiness: { trackedChanges: 2, openComments: 1, lockedItems: 0, unverified: 1 },
      savedStakeholders: [],
      sections: [
        {
          num: '1', title: 'Schedule to Clause 52.02 – Easements, Restrictions and Reserves',
          oldText: 'Land affected: Lot 1 on Plan of Subdivision 418920R, Ararat. Easement E-1 for drainage purposes is retained at 3.0 metres width.',
          newText: 'Land affected: Lot 1 and Lot 2 on Plan of Subdivision 418920R, Ararat. Easement E-1 for drainage purposes is varied to 3.5 metres width in accordance with Council Engineering Plan EP-2026-14.',
        },
        {
          num: '2', title: 'Explanatory Report & Strategic Assessment',
          oldText: 'The amendment supports residential infill development within the Ararat urban growth boundary and aligns with Clause 11.01-1S.',
          newText: 'The amendment supports staged residential infill development within the Ararat urban growth boundary, aligns with Clause 11.01-1S and Clause 19.03-3S (Integrated water management), and removes redundant title restrictions.',
        },
        {
          num: '3', title: 'Exhibition & Statutory Notice',
          oldText: 'Notice of the preparation of the amendment will be given to prescribed Ministers and adjoining landowners for 28 days.',
          newText: 'Notice of the preparation of the amendment will be given to prescribed Ministers, referral authorities, and adjoining landowners for a minimum exhibition period of 30 calendar days.',
        },
      ],
    },
    {
      id: 'keyplan',
      docId: '1924617',
      name: 'Demonstration Plan (Keyplan)',
      path: '\\Keystone live\\',
      version: '0.1',
      status: 'Draft',
      editorHref: 'editor-keyplan.html',
      isDynamic: false,
      isKeyplan: true,
      dynamicSummary: { fields: 0, conditions: 0, dataViews: 0 },
      readiness: { trackedChanges: 0, openComments: 0, lockedItems: 0, unverified: 1 },
      savedStakeholders: [],
      sections: [
        { num: '1', title: 'Introduction: Overview', oldText: "Clean, unpolluted air is essential to the well-being of Taranaki's communities and to the environment as a whole.", newText: "Clean, unpolluted air is essential to the well-being of Taranaki's communities and to the environment as a whole." },
        { num: '2', title: 'Regional Air Quality: Objective', oldText: "Objective: maintaining or enhancing ambient air quality in a manner that safeguards the health of the Region’s community.", newText: "Objective: maintaining or enhancing ambient air quality in a manner that safeguards the health of the Region’s community." },
        { num: '3', title: 'Regional Air Quality: Policies', oldText: "Policy 14-1: Consent decision-making for agrichemicals, Policy 14-2: Consent decision-making for other discharges into air, and Policy 14-3: Regional Rules for Air.", newText: "Policy 14-1: Consent decision-making for agrichemicals, Policy 14-2: Consent decision-making for other discharges into air, and Policy 14-3: Regional Rules for Air." },
      ],
    },
    {
      id: 'short-pds',
      docId: '9408605',
      name: 'Balanced Fund: Short Form PDS',
      path: '\\Root\\00. CAB Demo\\',
      version: '2.4',
      status: 'Published',
      editorHref: 'editor.html',
      isDynamic: true,
      isKeyplan: false,
      dynamicSummary: { fields: 22, conditions: 6, dataViews: 3 },
      readiness: { trackedChanges: 0, openComments: 0, lockedItems: 0, unverified: 0 },
      savedStakeholders: [
        { id: 'var-bal', name: 'MyOrg Balanced Fund', org: 'MyOrg Investments Pty Ltd', kind: 'variant', personId: '10401' },
        { id: 'var-con', name: 'MyOrg Conservative Balanced Fund', org: 'MyOrg Investments Pty Ltd', kind: 'variant', personId: '10402' },
        { id: 'stk-3', name: 'Sarah Jenkins', org: 'National Highways', kind: 'individual', personId: '10043' },
      ],
      sections: [
        {
          num: '1', title: 'Product Summary',
          oldText: 'Minimum initial investment: $5,000. Suggested investment timeframe: 5 years.',
          newText: 'Minimum initial investment: $2,500. Suggested investment timeframe: 5 years. Online applications now open via Investor Portal.',
        },
        {
          num: '2', title: 'Asset Allocation & Benchmarks',
          oldText: 'Growth assets target: 70% (range 55%–80%). Defensive assets target: 30% (range 20%–45%).',
          newText: 'Growth assets target: 72% (range 55%–82%). Defensive assets target: 28% (range 18%–45%), reflecting increased infrastructure allocation.',
        },
      ],
    },
  ];

  const SEED = {
    snapshots: [
      /* --- PDS (Dynamic) --- */
      {
        id: 'snap-101',
        docId: 'pds',
        name: 'December 2026 Draft – Balanced Fund',
        description: 'Pre-committee review snapshot with updated November fund size and reduced management fee.',
        createdAt: '2026-12-15 16:40',
        createdBy: 'Jennifer Park',
        docVersion: 'v0.11',
        locked: false,
        stakeholder: { id: 'var-bal', name: 'MyOrg Balanced Fund', personId: '10401' },
        options: {
          accessiblePdf: true,
          shellDocumentPreview: false,
          generateSnapshotCommentPoints: false,
          formOutputRequired: true,
          verificationsOutputRequired: true,
          hideVerificationsWatermark: false,
          reviewNotesOutputRequired: true,
          includeLatestChanges: true,
          proposalsOutputRequired: true,
          proposalMode: 'pointInTime',
          proposalDate: '2026-12-20',
          proposalTime: '09:00',
          proposalStates: ['approved', 'scheduled'],
        },
        outputs: [
          { id: 'out-101a', format: 'webPdf', status: 'complete', createdAt: '2026-12-15 16:41', size: '1.8 MB', pages: 12, includes: ['Accessible (PDF/UA)', 'Certificates', 'Review notes'] },
          { id: 'out-101b', format: 'printRgb', status: 'complete', createdAt: '2026-12-15 16:44', size: '4.2 MB', pages: 12, includes: ['Certificates'] },
        ],
      },
      {
        id: 'snap-102',
        docId: 'pds',
        name: 'November 2026 Approved Release – Balanced Fund',
        description: 'Locked sign-off snapshot published to investors and adviser portals for November.',
        createdAt: '2026-11-30 11:15',
        createdBy: 'Sarah Chen',
        docVersion: 'v0.10',
        locked: true,
        stakeholder: { id: 'var-bal', name: 'MyOrg Balanced Fund', personId: '10401' },
        options: {
          accessiblePdf: true,
          shellDocumentPreview: false,
          generateSnapshotCommentPoints: true,
          formOutputRequired: true,
          verificationsOutputRequired: true,
          hideVerificationsWatermark: true,
          reviewNotesOutputRequired: false,
          includeLatestChanges: false,
          proposalsOutputRequired: false,
          proposalMode: 'pointInTime',
          proposalDate: '',
          proposalTime: '',
          proposalStates: [],
        },
        outputs: [
          { id: 'out-102a', format: 'webPdf', status: 'complete', createdAt: '2026-11-30 11:16', size: '1.7 MB', pages: 12, includes: ['Accessible (PDF/UA)', 'Certificates'] },
          { id: 'out-102b', format: 'html', status: 'complete', createdAt: '2026-11-30 11:18', size: '640 KB', pages: 1, includes: ['Accessible (PDF/UA)'] },
          { id: 'out-102c', format: 'portal', status: 'complete', createdAt: '2026-11-30 11:20', size: 'Live', pages: 12, includes: ['Comment points'] },
        ],
      },
      {
        id: 'snap-103',
        docId: 'pds',
        name: 'November 2026 Release – Conservative Balanced',
        description: 'Published snapshot for Conservative Balanced Fund variant.',
        createdAt: '2026-11-30 11:25',
        createdBy: 'Sarah Chen',
        docVersion: 'v0.10',
        locked: true,
        stakeholder: { id: 'var-con', name: 'MyOrg Conservative Balanced Fund', personId: '10402' },
        options: {
          accessiblePdf: true,
          shellDocumentPreview: false,
          generateSnapshotCommentPoints: false,
          formOutputRequired: false,
          verificationsOutputRequired: true,
          hideVerificationsWatermark: true,
          reviewNotesOutputRequired: false,
          includeLatestChanges: false,
          proposalsOutputRequired: false,
          proposalMode: 'pointInTime',
          proposalDate: '',
          proposalTime: '',
          proposalStates: [],
        },
        outputs: [
          { id: 'out-103a', format: 'webPdf', status: 'complete', createdAt: '2026-11-30 11:26', size: '1.6 MB', pages: 11, includes: ['Accessible (PDF/UA)', 'Certificates'] },
        ],
      },
      {
        id: 'snap-104',
        docId: 'pds',
        name: 'Dynamic Placeholder Check (Shell Preview)',
        description: 'Author QA check showing raw data field tokens and conditional block markers.',
        createdAt: '2026-12-10 09:05',
        createdBy: 'Michael Torres',
        docVersion: 'v0.11',
        locked: false,
        stakeholder: null,
        options: {
          accessiblePdf: false,
          shellDocumentPreview: true,
          generateSnapshotCommentPoints: false,
          formOutputRequired: true,
          verificationsOutputRequired: false,
          hideVerificationsWatermark: false,
          reviewNotesOutputRequired: true,
          includeLatestChanges: true,
          proposalsOutputRequired: true,
          proposalMode: 'inline',
          proposalDate: '',
          proposalTime: '',
          proposalStates: ['open', 'ready', 'approved', 'scheduled'],
        },
        outputs: [],
      },

      /* --- DTP (Standard / Non-dynamic) --- */
      {
        id: 'snap-201',
        docId: 'dtp',
        name: 'Amendment C49arat – Exhibition Draft v0.5',
        description: 'Updated Schedule to Clause 52.02 with revised drainage easement width for Council review.',
        createdAt: '2026-12-14 14:22',
        createdBy: 'Jennifer Park',
        docVersion: 'v0.5',
        locked: false,
        stakeholder: null,
        options: {
          accessiblePdf: true,
          shellDocumentPreview: false,
          generateSnapshotCommentPoints: true,
          formOutputRequired: false,
          verificationsOutputRequired: true,
          hideVerificationsWatermark: false,
          reviewNotesOutputRequired: true,
          includeLatestChanges: true,
          proposalsOutputRequired: false,
          proposalMode: 'pointInTime',
          proposalDate: '',
          proposalTime: '',
          proposalStates: [],
        },
        outputs: [
          { id: 'out-201a', format: 'webPdf', status: 'complete', createdAt: '2026-12-14 14:23', size: '940 KB', pages: 6, includes: ['Accessible (PDF/UA)', 'Review notes'] },
          { id: 'out-201b', format: 'printCmyk', status: 'complete', createdAt: '2026-12-14 14:26', size: '3.1 MB', pages: 6, includes: ['Certificates'] },
        ],
      },
      {
        id: 'snap-202',
        docId: 'dtp',
        name: 'Amendment C49arat – Baseline v0.4 (Gazetted)',
        description: 'Locked baseline prior to easement width variation.',
        createdAt: '2026-11-18 10:05',
        createdBy: 'Priya Nair',
        docVersion: 'v0.4',
        locked: true,
        stakeholder: null,
        options: {
          accessiblePdf: true,
          shellDocumentPreview: false,
          generateSnapshotCommentPoints: false,
          formOutputRequired: false,
          verificationsOutputRequired: true,
          hideVerificationsWatermark: true,
          reviewNotesOutputRequired: false,
          includeLatestChanges: false,
          proposalsOutputRequired: false,
          proposalMode: 'pointInTime',
          proposalDate: '',
          proposalTime: '',
          proposalStates: [],
        },
        outputs: [
          { id: 'out-202a', format: 'webPdf', status: 'complete', createdAt: '2026-11-18 10:06', size: '890 KB', pages: 6, includes: ['Accessible (PDF/UA)', 'Certificates'] },
          { id: 'out-202b', format: 'portal', status: 'complete', createdAt: '2026-11-18 10:12', size: 'Live', pages: 6, includes: ['Accessible (PDF/UA)'] },
        ],
      },

      /* --- Short Form PDS (Dynamic) --- */
      {
        id: 'snap-301',
        docId: 'short-pds',
        name: 'FY26 Q4 Final – Balanced Fund',
        description: 'Approved final PDS release with updated minimum investment threshold.',
        createdAt: '2026-12-12 15:10',
        createdBy: 'Sarah Chen',
        docVersion: 'v2.4',
        locked: true,
        stakeholder: { id: 'var-bal', name: 'MyOrg Balanced Fund', personId: '10401' },
        options: {
          accessiblePdf: true,
          shellDocumentPreview: false,
          generateSnapshotCommentPoints: false,
          formOutputRequired: true,
          verificationsOutputRequired: true,
          hideVerificationsWatermark: true,
          reviewNotesOutputRequired: false,
          includeLatestChanges: false,
          proposalsOutputRequired: false,
          proposalMode: 'pointInTime',
          proposalDate: '',
          proposalTime: '',
          proposalStates: [],
        },
        outputs: [
          { id: 'out-301a', format: 'webPdf', status: 'complete', createdAt: '2026-12-12 15:12', size: '2.1 MB', pages: 8, includes: ['Accessible (PDF/UA)', 'Form elements', 'Certificates'] },
          { id: 'out-301b', format: 'printCmyk', status: 'complete', createdAt: '2026-12-12 15:15', size: '5.4 MB', pages: 8, includes: ['Form elements', 'Certificates'] },
        ],
      },
      {
        id: 'snap-302',
        docId: 'short-pds',
        name: 'FY26 Q3 Release – Balanced Fund',
        description: 'Previous quarter baseline PDS.',
        createdAt: '2026-09-30 09:45',
        createdBy: 'Sarah Chen',
        docVersion: 'v2.3',
        locked: true,
        stakeholder: { id: 'var-bal', name: 'MyOrg Balanced Fund', personId: '10401' },
        options: {
          accessiblePdf: true,
          shellDocumentPreview: false,
          generateSnapshotCommentPoints: false,
          formOutputRequired: true,
          verificationsOutputRequired: true,
          hideVerificationsWatermark: true,
          reviewNotesOutputRequired: false,
          includeLatestChanges: false,
          proposalsOutputRequired: false,
          proposalMode: 'pointInTime',
          proposalDate: '',
          proposalTime: '',
          proposalStates: [],
        },
        outputs: [
          { id: 'out-302a', format: 'webPdf', status: 'complete', createdAt: '2026-09-30 09:47', size: '2.0 MB', pages: 8, includes: ['Accessible (PDF/UA)', 'Certificates'] },
        ],
      },
    ],

    groupBatches: [
      {
        id: 'grp-501',
        docId: 'pds',
        name: 'November Investor Pack – Statutory Consultees',
        description: 'Personalised Print PDF (RGB) mailout pack for all members of Statutory Consultees.',
        groupName: 'Statutory Consultees',
        format: 'printRgb',
        createdAt: '2026-12-01 08:30',
        createdBy: 'Jennifer Park',
        locked: true,
        status: 'complete',
        includes: ['Accessible (PDF/UA)', 'Certificates'],
        members: [
          { id: 'stk-1', personId: '10041', name: 'Eleanor Vance', org: 'Environment Agency', status: 'complete', size: '1.8 MB' },
          { id: 'stk-2', personId: '10042', name: 'Marcus Thorne', org: 'Historic England', status: 'complete', size: '1.8 MB' },
          { id: 'stk-3', personId: '10043', name: 'Sarah Jenkins', org: 'National Highways', status: 'complete', size: '1.7 MB' },
          { id: 'stk-4', personId: '10044', name: 'Dr. Aris Patel', org: 'Natural England', status: 'complete', size: '1.8 MB' },
          { id: 'stk-5', personId: '10045', name: 'Claire Beaumont', org: 'Thames Water Utilities', status: 'complete', size: '1.9 MB' },
          { id: 'stk-6', personId: '10046', name: 'David Okafor', org: 'County Planning Authority', status: 'complete', size: '1.8 MB' },
        ],
      },
      {
        id: 'grp-502',
        docId: 'short-pds',
        name: 'Q4 Adviser Distribution – Developers & Agents',
        description: 'Commercial CMYK print batch for regional adviser & developer group.',
        groupName: 'Developers & Agents',
        format: 'printCmyk',
        createdAt: '2026-12-12 16:05',
        createdBy: 'Michael Torres',
        locked: false,
        status: 'complete',
        includes: ['Form elements', 'Certificates'],
        members: [
          { id: 'stk-7', personId: '10047', name: 'Liam Gallagher', org: 'Barratt Strategic Land', status: 'complete', size: '5.1 MB' },
          { id: 'stk-8', personId: '10048', name: 'Hannah Al-Mansoor', org: 'Savills Planning', status: 'complete', size: '5.2 MB' },
          { id: 'stk-9', personId: '10049', name: 'Tomoko Sato', org: 'Cala Homes', status: 'complete', size: '5.1 MB' },
        ],
      },
    ],

    comparisons: [
      {
        id: 'cmp-701',
        docId: 'pds',
        baseSnapId: 'snap-102',
        targetSnapId: 'snap-101',
        format: 'webPdf',
        createdAt: '2026-12-15 16:52',
        createdBy: 'Jennifer Park',
        status: 'complete',
        insertions: 6,
        deletions: 5,
        changedSections: 4,
      },
      {
        id: 'cmp-702',
        docId: 'dtp',
        baseSnapId: 'snap-202',
        targetSnapId: 'snap-201',
        format: 'webPdf',
        createdAt: '2026-12-14 14:40',
        createdBy: 'Jennifer Park',
        status: 'complete',
        insertions: 4,
        deletions: 3,
        changedSections: 3,
      },
    ],
  };

  function clone(o) {
    return typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o));
  }

  function load() {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) { /* ignore */ }
    const data = clone(SEED);
    save(data);
    return data;
  }

  function save(data) {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (_) { /* ignore */ }
  }

  function reset() {
    try { sessionStorage.removeItem(STORE_KEY); } catch (_) { /* ignore */ }
    return load();
  }

  function fmtById(id) {
    return OUTPUT_FORMATS.find((f) => f.id === id) || OUTPUT_FORMATS[0];
  }

  function docById(id) {
    return DOCUMENTS.find((d) => d.id === id) || DOCUMENTS[0];
  }

  /* ---------- Document Stakeholders & Groups (shared between Editors & Publishing) ---------- */
  const DOC_STK_KEY = 'ks.doc.stakeholders.v1';

  const SEED_DOC_STK = {
    pds: [
      { id: 'var-bal', kind: 'individual', name: 'MyOrg Balanced Fund', org: 'MyOrg Investments Pty Ltd', personId: '10401' },
      { id: 'var-con', kind: 'individual', name: 'MyOrg Conservative Balanced Fund', org: 'MyOrg Investments Pty Ltd', personId: '10402' },
      { id: 'STK-1001', kind: 'individual', name: 'Dr Eleanor Whitaker', org: 'Environment Agency', personId: 'STK-1001' },
      { id: 'grp-1', kind: 'group', name: 'Statutory Consultees' },
    ],
    dtp: [],
    'short-pds': [
      { id: 'var-bal', kind: 'individual', name: 'MyOrg Balanced Fund', org: 'MyOrg Investments Pty Ltd', personId: '10401' },
      { id: 'var-con', kind: 'individual', name: 'MyOrg Conservative Balanced Fund', org: 'MyOrg Investments Pty Ltd', personId: '10402' },
      { id: 'grp-2', kind: 'group', name: 'Developers & Agents' },
    ],
  };

  function loadAllDocStakeholders() {
    try {
      const raw = sessionStorage.getItem(DOC_STK_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) { /* ignore */ }
    const fresh = clone(SEED_DOC_STK);
    try { sessionStorage.setItem(DOC_STK_KEY, JSON.stringify(fresh)); } catch (_) { /* ignore */ }
    return fresh;
  }

  function getDocStakeholders(docId) {
    const all = loadAllDocStakeholders();
    return Array.isArray(all[docId]) ? all[docId] : [];
  }

  function saveDocStakeholders(docId, list) {
    const all = loadAllDocStakeholders();
    all[docId] = list;
    try { sessionStorage.setItem(DOC_STK_KEY, JSON.stringify(all)); } catch (_) { /* ignore */ }
  }

  function renderDocStakeholdersCard(docId) {
    const KS = window.KS;
    if (!KS) return '';
    const { esc, icon } = KS;
    const list = getDocStakeholders(docId);
    const indivs = list.filter((x) => x.kind === 'individual');
    const groups = list.filter((x) => x.kind === 'group');
    const SD = window.KSStakeholders;
    const stkData = SD && SD.get ? SD.get() : { stakeholders: [], groups: [] };
    const memberCount = (gid, gname) => (stkData.stakeholders || []).filter((s) => (s.groups || []).includes(gid) || (s.groups || []).includes(gname)).length;

    const row = (x) => `
      <li class="flex items-center justify-between gap-xs px-sm py-1 rounded-sm border border-light-outline-subtle bg-light-surface text-body-sm">
        <span class="inline-flex items-center gap-xs min-w-0">
          ${icon(x.kind === 'group' ? 'groups' : 'person', 15, x.kind === 'group' ? 'text-[#5B1E96] shrink-0' : 'text-light-primary shrink-0')}
          <span class="truncate font-medium text-light-on-surface">${esc(x.name)}</span>
          ${x.kind === 'group' ? `<span class="text-[11px] text-light-on-surface-muted shrink-0">(${memberCount(x.id, x.name)})</span>` : (x.personId ? `<span class="text-[11px] font-mono text-light-on-surface-muted shrink-0">${esc(x.personId)}</span>` : '')}
        </span>
        <button type="button" data-docstk-rm="${esc(x.kind)}:${esc(x.id)}" title="Remove ${esc(x.name)}" aria-label="Remove ${esc(x.name)}" class="w-5 h-5 rounded-sm inline-flex items-center justify-center text-light-on-surface-muted hover:bg-light-error-container hover:text-light-error shrink-0">${icon('close', 14)}</button>
      </li>`;

    return `
      <div class="rounded-md border border-light-outline-subtle bg-light-surface-subtle/60 p-sm mb-md" data-docstk-card="${esc(docId)}">
        <div class="flex items-center justify-between gap-xs mb-xs">
          <p class="text-title-sm flex items-center gap-xs">${icon('people_outline', 16, 'text-light-primary')}Document stakeholders</p>
          <span class="text-label-sm text-light-on-surface-muted tabular-nums">${list.length}</span>
        </div>
        <p class="text-body-sm text-light-on-surface-variant mb-sm">Stakeholders and groups attached here are selectable on the Publishing screen.</p>
        ${list.length ? `
          <ul class="flex flex-col gap-1 mb-sm">
            ${groups.map(row).join('')}
            ${indivs.map(row).join('')}
          </ul>
        ` : `<p class="text-body-sm text-light-on-surface-muted italic mb-sm">No stakeholders or groups attached yet.</p>`}
        <div class="flex flex-col gap-xs">
          <button type="button" data-docstk-add="${esc(docId)}" class="w-full inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm border border-light-outline bg-light-surface text-label-md hover:bg-light-surface-subtle">
            ${icon('person_add', 16)}Add stakeholder or group…
          </button>
          <a href="publish.html?doc=${esc(docId)}" class="w-full inline-flex items-center justify-center gap-xs px-sm py-xs rounded-sm text-label-sm text-light-primary hover:bg-light-primary-container">
            ${icon('publish', 15)}Open Publishing with these stakeholders
          </a>
        </div>
      </div>`;
  }

  function openDocStakeholdersPicker(docId, onChange) {
    const KS = window.KS;
    const SD = window.KSStakeholders;
    if (!KS || !SD || !SD.get) return;
    const { esc, icon } = KS;
    const stkData = SD.get();
    const existing = getDocStakeholders(docId);
    const chosen = new Map(existing.map((x) => [`${x.kind}:${x.id}`, x]));
    let tab = 'individual';
    let q = '';

    const allIndiv = (stkData.stakeholders || []).map((s) => ({
      id: s.id,
      kind: 'individual',
      name: SD.fullName ? SD.fullName(s) : (s.fullName || s.username || s.id),
      org: s.organisation || '',
      personId: s.id,
      username: s.username || '',
    }));
    const allGrps = (stkData.groups || []).map((g) => ({
      id: g.id,
      kind: 'group',
      name: g.name,
      desc: g.description || '',
      count: (stkData.stakeholders || []).filter((s) => (s.groups || []).includes(g.id) || (s.groups || []).includes(g.name)).length,
    }));

    const box = KS.dialog({
      title: 'Add stakeholders or groups to document',
      size: 'max-w-xl',
      confirm: 'Save document stakeholders',
      cancel: 'Cancel',
      body: `
        <div class="flex flex-col gap-sm">
          <p class="text-body-sm text-light-on-surface-variant">Selected stakeholders and groups will appear as quick-pick options on the Publishing screen for this document.</p>
          <div class="flex items-center justify-between gap-sm flex-wrap">
            <div role="tablist" aria-label="Stakeholder type" class="inline-flex rounded-sm border border-light-outline overflow-hidden text-label-sm">
              <button type="button" role="tab" data-dp-tab="individual" aria-selected="true" class="px-md py-1 bg-light-primary-container text-light-primary font-semibold">Individuals (${allIndiv.length})</button>
              <button type="button" role="tab" data-dp-tab="group" aria-selected="false" class="px-md py-1 border-l border-light-outline hover:bg-light-surface-subtle">Stakeholder groups (${allGrps.length})</button>
            </div>
            <span id="dpSelCount" class="text-label-sm text-light-primary font-medium"></span>
          </div>
          <div class="relative">
            ${icon('search', 16, 'absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none')}
            <input id="dpQ" type="search" placeholder="Search by name, organisation, Person ID or User ID…" class="w-full rounded-sm border border-light-outline bg-light-surface pl-8 pr-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0" />
          </div>
          <div id="dpList" class="max-h-72 overflow-y-auto rounded-sm border border-light-outline-subtle divide-y divide-light-outline-subtle"></div>
        </div>
      `,
      onConfirm: () => {
        saveDocStakeholders(docId, [...chosen.values()]);
        if (typeof onChange === 'function') onChange();
        KS.toast(`Saved ${chosen.size} document ${chosen.size === 1 ? 'stakeholder' : 'stakeholders & groups'}.`);
      },
    });

    const paint = () => {
      const tok = q.trim().toLowerCase();
      box.querySelector('#dpSelCount').textContent = `${chosen.size} attached to document`;
      box.querySelectorAll('[data-dp-tab]').forEach((b) => {
        const on = b.dataset.dpTab === tab;
        b.setAttribute('aria-selected', String(on));
        b.className = `px-md py-1 ${b.dataset.dpTab === 'group' ? 'border-l border-light-outline ' : ''}${on ? 'bg-light-primary-container text-light-primary font-semibold' : 'hover:bg-light-surface-subtle'}`;
      });
      const listEl = box.querySelector('#dpList');
      if (tab === 'individual') {
        const rows = allIndiv.filter((s) => !tok || `${s.name} ${s.org} ${s.personId} ${s.username}`.toLowerCase().includes(tok));
        listEl.innerHTML = rows.length ? rows.map((s) => {
          const k = `individual:${s.id}`;
          return `
            <label class="flex items-center justify-between gap-sm px-sm py-xs cursor-pointer hover:bg-light-surface-subtle text-body-sm">
              <span class="flex items-center gap-sm min-w-0">
                <input type="checkbox" data-dp-chk="${esc(k)}" ${chosen.has(k) ? 'checked' : ''} class="rounded-sm shrink-0" />
                <span class="min-w-0">
                  <span class="block font-medium truncate">${esc(s.name)}</span>
                  <span class="block text-label-sm text-light-on-surface-muted truncate">${esc(s.org)}${s.username ? ' · ' + esc(s.username) : ''}</span>
                </span>
              </span>
              <span class="text-label-sm font-mono text-light-on-surface-muted shrink-0">${esc(s.personId)}</span>
            </label>`;
        }).join('') : `<p class="p-md text-body-sm text-light-on-surface-muted text-center">No stakeholders match "${esc(q)}".</p>`;
      } else {
        const rows = allGrps.filter((g) => !tok || `${g.name} ${g.desc}`.toLowerCase().includes(tok));
        listEl.innerHTML = rows.length ? rows.map((g) => {
          const k = `group:${g.id}`;
          return `
            <label class="flex items-center justify-between gap-sm px-sm py-xs cursor-pointer hover:bg-light-surface-subtle text-body-sm">
              <span class="flex items-center gap-sm min-w-0">
                <input type="checkbox" data-dp-chk="${esc(k)}" ${chosen.has(k) ? 'checked' : ''} class="rounded-sm shrink-0" />
                <span class="min-w-0">
                  <span class="block font-medium truncate">${esc(g.name)}</span>
                  ${g.desc ? `<span class="block text-label-sm text-light-on-surface-muted truncate">${esc(g.desc)}</span>` : ''}
                </span>
              </span>
              <span class="text-label-sm text-light-on-surface-muted shrink-0">${g.count} members</span>
            </label>`;
        }).join('') : `<p class="p-md text-body-sm text-light-on-surface-muted text-center">No stakeholder groups match "${esc(q)}".</p>`;
      }
    };

    box.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-dp-tab]');
      if (tb) { tab = tb.dataset.dpTab; paint(); }
    });
    box.addEventListener('input', (e) => {
      if (e.target.id === 'dpQ') { q = e.target.value; paint(); }
    });
    box.addEventListener('change', (e) => {
      const k = e.target.dataset.dpChk;
      if (!k) return;
      if (e.target.checked) {
        const [kind, id] = k.split(':');
        const item = kind === 'group' ? allGrps.find((g) => g.id === id) : allIndiv.find((s) => s.id === id);
        if (item) chosen.set(k, kind === 'group' ? { id: item.id, kind: 'group', name: item.name } : { id: item.id, kind: 'individual', name: item.name, org: item.org, personId: item.personId });
      } else {
        chosen.delete(k);
      }
      box.querySelector('#dpSelCount').textContent = `${chosen.size} attached to document`;
    });

    paint();
    const inp = box.querySelector('#dpQ');
    if (inp) inp.focus();
  }

  function bindDocStakeholdersPanel(panelEl, docId, onChange) {
    if (!panelEl || panelEl.dataset.docstkBound) return;
    panelEl.dataset.docstkBound = '1';
    panelEl.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-docstk-add]');
      if (addBtn) {
        openDocStakeholdersPicker(addBtn.dataset.docstkAdd || docId, onChange);
        return;
      }
      const rmBtn = e.target.closest('[data-docstk-rm]');
      if (rmBtn) {
        const [kind, id] = rmBtn.dataset.docstkRm.split(':');
        const next = getDocStakeholders(docId).filter((x) => !(x.kind === kind && x.id === id));
        saveDocStakeholders(docId, next);
        if (typeof onChange === 'function') onChange();
        if (window.KS) window.KS.toast('Removed from document stakeholders.');
      }
    });
  }

  window.KSPublishData = {
    OUTPUT_FORMATS,
    INCLUDE_OPTIONS,
    PROPOSAL_STATES,
    DOCUMENTS,
    load,
    save,
    reset,
    fmtById,
    docById,
    getDocStakeholders,
    saveDocStakeholders,
    renderDocStakeholdersCard,
    openDocStakeholdersPicker,
    bindDocStakeholdersPanel,
  };
})();

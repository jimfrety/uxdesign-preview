/* Evidence Library data model and sample records (Objective Keystone prototype). */
(() => {
  'use strict';

  const TYPES = [
    { id: 'Shared content', icon: 'article' },
    { id: 'Document', icon: 'description' },
    { id: 'Form', icon: 'fact_check' },
    { id: 'File', icon: 'table_chart' },
    { id: 'Email', icon: 'mail' },
    { id: 'Web snapshot', icon: 'language' },
    { id: 'Note', icon: 'sticky_note_2' },
  ];
  const TYPE_ICON = Object.fromEntries(TYPES.map((t) => [t.id, t.icon]));

  const LIBRARIES = [
    { id: 'lib-pds', name: 'PDS verification — Q2 2026', owner: 'Priya Naidoo', classification: 'Internal', state: 'Live', scope: 'Workspace', template: 'FSI control verification', retention: '7 years — FSI statutory', publicHosting: false, aiIndexing: true, emailIntake: true, tags: ['pds', 'q2-2026', 'fsi'], updated: '2026-05-01', archived: false, desc: 'Reusable evidence supporting Q2 2026 Product Disclosure Statement verifications.', audit: [{ when: '2026-05-01', who: 'Priya Naidoo', what: 'Set library state to Live' }, { when: '2026-04-20', who: 'Jennifer Park', what: 'Enabled permission-aware AI indexing' }] },
    { id: 'lib-tmd', name: 'TMD breach register', owner: 'Marcus Chen', classification: 'Confidential', state: 'Live', scope: 'Department', template: 'TMD evidence pack', retention: '10 years — Regulatory / Audit', publicHosting: false, aiIndexing: true, emailIntake: true, tags: ['tmd', 'ddo', 'breach'], updated: '2026-04-28', archived: false, desc: 'Target Market Determination breach notifications, remediation plans, and ASIC correspondence.', audit: [{ when: '2026-04-28', who: 'Marcus Chen', what: 'Created TMD breach register library' }] },
    { id: 'lib-climate', name: 'Climate disclosure source pack', owner: 'Aisha Patel', classification: 'Internal', state: 'Read-only', scope: 'Project', template: 'FSI control verification', retention: '7 years — FSI statutory', publicHosting: true, aiIndexing: true, emailIntake: false, tags: ['climate', 'esg'], updated: '2026-04-30', archived: false, desc: 'Emissions calculations, fee schedules, and third-party assurance notes for climate reporting.', audit: [{ when: '2026-04-30', who: 'Aisha Patel', what: 'Set library state to Read-only for assurance freeze' }, { when: '2026-04-29', who: 'Aisha Patel', what: 'Enabled public URL hosting' }] },
    { id: 'lib-audit', name: 'Internal audit FY25', owner: 'David Olsson', classification: 'Confidential', state: 'Archived', scope: 'Tenant', template: 'Custom', retention: '10 years — Regulatory / Audit', publicHosting: false, aiIndexing: false, emailIntake: false, tags: ['audit', 'fy25'], updated: '2025-12-19', archived: true, desc: 'Archived FY25 internal audit working papers, attestations, and standard wording blocks.', audit: [{ when: '2025-12-19', who: 'David Olsson', what: 'Archived library after FY25 sign-off' }] },
  ];

  const ITEMS = [
    { id: 'ev-01', title: 'Fees and costs summary — template block', ref: 'fees-costs-summary.docx', type: 'Shared content', status: 'Approved', classification: 'Internal', updated: '2026-04-16', owner: 'Priya Naidoo', tags: ['fees', 'shared-content'], links: 9, libs: ['lib-pds', 'lib-climate'], summary: 'Standard RG 97 fees and costs summary table reused across all retail PDS documents.' },
    { id: 'ev-02', title: 'Breach notification BR-2026-014', ref: 'KS-FRM-514', type: 'Form', status: 'Approved', classification: 'Confidential', updated: '2026-04-20', owner: 'Marcus Chen', tags: ['breach', 'notification'], links: 2, libs: ['lib-pds', 'lib-tmd'], summary: 'Formal breach notification covering delayed distribution of updated TMD to platform partners.' },
    { id: 'ev-03', title: 'Audit working paper — unit pricing', ref: 'unit-pricing-working-paper.pdf', type: 'Document', status: 'Approved', classification: 'Confidential', updated: '2025-11-07', owner: 'David Olsson', tags: ['audit', 'unit-pricing'], links: 4, libs: ['lib-pds', 'lib-audit'], summary: 'FY25 internal audit testing of daily unit pricing tolerance checks and sign-off controls.' },
    { id: 'ev-04', title: 'Re: Unit pricing error — remediation plan', ref: 'unit-pricing-remediation.eml', type: 'Email', status: 'Draft', classification: 'Confidential', updated: '2025-10-14', owner: 'David Olsson', tags: ['remediation', 'unit-pricing'], links: 1, libs: ['lib-pds', 'lib-audit'], summary: 'Email thread confirming remediation timeline and member compensation calculation method.' },
    { id: 'ev-05', title: 'Re: PDS Growth Fund — final sign-off', ref: 'pds-growth-fund-signoff.msg', type: 'Email', status: 'Approved', classification: 'Internal', updated: '2026-04-22', owner: 'Priya Naidoo', tags: ['pds', 'sign-off'], links: 2, libs: ['lib-pds'], summary: 'Legal and product final sign-off email for Q2 2026 Growth Fund PDS release.' },
    { id: 'ev-06', title: 'Fee schedule — Q2 2026', ref: 'fees-q2-2026.xlsx', type: 'File', status: 'Approved', classification: 'Internal', updated: '2026-04-25', owner: 'Aisha Patel', tags: ['fees', 'q2-2026'], links: 5, libs: ['lib-pds', 'lib-climate'], summary: 'Approved management fee, performance fee, and transaction cost schedule for Q2 2026.' },
    { id: 'ev-07', title: 'Investment policy statement v3.2', ref: 'investment-policy-v3.2.pdf', type: 'Document', status: 'Approved', classification: 'Internal', updated: '2026-04-12', owner: 'Priya Naidoo', tags: ['ips', 'investment'], links: 3, libs: ['lib-pds', 'lib-climate'], summary: 'Board-approved investment policy statement detailing asset allocation ranges and ESG exclusions.' },
    { id: 'ev-08', title: 'Risk profile descriptions', ref: 'risk-profile-descriptions.docx', type: 'Shared content', status: 'Approved', classification: 'Internal', updated: '2026-04-20', owner: 'Priya Naidoo', tags: ['risk', 'shared-content'], links: 8, libs: ['lib-pds'], summary: 'Standard Risk Measure (SRM) band descriptions and negative return frequency wording.' },
    { id: 'ev-09', title: 'Distributor onboarding form — 2026', ref: 'KS-FRM-318', type: 'Form', status: 'Approved', classification: 'Confidential', updated: '2026-04-04', owner: 'Marcus Chen', tags: ['tmd', 'distributor'], links: 1, libs: ['lib-pds', 'lib-tmd'], summary: 'Completed DDO distributor onboarding and reporting obligation questionnaire.' },
    { id: 'ev-10', title: 'APRA prudential standard CPS 230', ref: 'apra.gov.au', type: 'Web snapshot', status: 'To check', classification: 'Public', updated: '2026-03-08', owner: 'Aisha Patel', tags: ['apra', 'cps-230'], links: 4, libs: ['lib-pds', 'lib-climate'], sourceChanged: 'Source changed 14 Oct 2026', summary: 'Captured snapshot of APRA CPS 230 Operational Risk Management standard. Source page changed since capture.' },
    { id: 'ev-11', title: 'Reviewer note — fee disclosure ambiguity', ref: 'Note', type: 'Note', status: 'Draft', classification: 'Internal', updated: '2026-04-29', owner: 'Marcus Chen', tags: ['review', 'fees'], links: 0, libs: ['lib-pds', 'lib-tmd'], summary: 'Clarify whether indirect cost ratio footnote applies to wholesale feeder classes.' },
    { id: 'ev-12', title: 'External actuary report — March 2026', ref: 'actuary-march-2026.pdf', type: 'File', status: 'Approved', classification: 'Confidential', updated: '2026-04-05', owner: 'David Olsson', tags: ['actuary', 'risk'], links: 2, libs: ['lib-pds', 'lib-audit'], summary: 'Independent actuarial review of insurance in super assumptions and reserve adequacy.' },
    { id: 'ev-21', title: 'Signed board paper cover — Feb 2026', ref: 'board-paper-cover.png', type: 'File', status: 'Approved', classification: 'Confidential', updated: '2026-03-03', owner: 'David Olsson', tags: ['governance', 'scan'], links: 1, libs: ['lib-audit'], summary: 'Scanned cover page of the Board Risk Committee pack with wet-ink chair endorsement.' },
    { id: 'ev-22', title: 'Product labelling mock — Growth Fund', ref: 'growth-fund-label.jpg', type: 'File', status: 'To check', classification: 'Internal', updated: '2026-04-21', owner: 'Priya Naidoo', tags: ['marketing', 'label'], links: 0, libs: ['lib-pds'], summary: 'Marketing label artwork submitted as evidence for disclosure consistency checks.' },
    { id: 'ev-13', title: 'Re: ASIC query — target market wording', ref: 'asic-tmd-query-response.eml', type: 'Email', status: 'To check', classification: 'Confidential', updated: '2026-04-18', owner: 'Marcus Chen', tags: ['tmd', 'asic'], links: 1, libs: ['lib-pds', 'lib-tmd'], summary: 'Response to ASIC informal query regarding distribution conditions for high-growth option.' },
    { id: 'ev-14', title: 'Indirect cost ratio workings — Q2 2026', ref: 'icr-workings-q2-2026.xlsx', type: 'File', status: 'To check', classification: 'Internal', updated: '2026-04-27', owner: 'Marcus Chen', tags: ['fees', 'icr'], links: 3, libs: ['lib-pds', 'lib-tmd'], summary: 'Spreadsheet backing the Q2 2026 indirect cost ratio figures cited in the PDS.' },
    { id: 'ev-15', title: 'Distributor attestation — Q2 2026', ref: 'KS-FRM-402', type: 'Form', status: 'Approved', classification: 'Internal', updated: '2026-04-29', owner: 'David Olsson', tags: ['tmd', 'attestation'], links: 2, libs: ['lib-audit', 'lib-tmd'], summary: 'Quarterly distributor compliance attestation confirming adherence to TMD conditions.' },
    { id: 'ev-16', title: 'Consumer advisory warning — standard wording', ref: 'consumer-advisory-warning.docx', type: 'Shared content', status: 'Approved', classification: 'Internal', updated: '2026-04-24', owner: 'David Olsson', tags: ['warning', 'shared-content'], links: 6, libs: ['lib-audit', 'lib-climate'], summary: 'Prescribed RG 97 consumer advisory warning box used at the top of the Fees section.' },
    { id: 'ev-17', title: 'Scope 3 financed emissions methodology', ref: 'scope3-emissions-methodology.pdf', type: 'Document', status: 'To check', classification: 'Internal', updated: '2026-04-30', owner: 'Aisha Patel', tags: ['climate', 'emissions'], links: 3, libs: ['lib-climate'], summary: 'PCAF-aligned methodology note for calculating listed equity and corporate bond emissions.' },
    { id: 'ev-18', title: 'External assurance letter — climate metrics', ref: 'assurance-fy26.pdf', type: 'File', status: 'Approved', classification: 'Internal', updated: '2026-04-28', owner: 'Aisha Patel', tags: ['climate', 'assurance'], links: 2, libs: ['lib-climate'], summary: 'Limited assurance opinion from external auditor on FY26 Scope 1 & 2 disclosures.' },
    { id: 'ev-19', title: 'TMD review trigger log — Q1 2026', ref: 'tmd-triggers-q1.xlsx', type: 'File', status: 'Approved', classification: 'Confidential', updated: '2026-04-15', owner: 'Marcus Chen', tags: ['tmd', 'triggers'], links: 1, libs: ['lib-tmd'], summary: 'Quarterly log of complaint volumes and significant dealing checks against TMD triggers.' },
    { id: 'ev-20', title: 'Board Risk Committee minutes — Feb 2026', ref: 'brc-minutes-feb-2026.pdf', type: 'Document', status: 'Approved', classification: 'Confidential', updated: '2026-03-02', owner: 'David Olsson', tags: ['governance', 'board'], links: 2, libs: ['lib-audit', 'lib-climate'], summary: 'Approved extract of Board Risk Committee minutes noting CPS 230 readiness.' },
  ];

  let nextLib = 5, nextEv = 23;

  const libraries = () => LIBRARIES;
  const libById = (id) => LIBRARIES.find((l) => l.id === id) || LIBRARIES[0];
  const itemsIn = (libId) => ITEMS.filter((i) => i.libs.includes(libId));
  const otherLibs = (libId) => LIBRARIES.filter((l) => l.id !== libId);
  const recentElsewhere = (libId) => {
    const others = otherLibs(libId);
    const seen = new Set();
    const out = [];
    const sorted = [...ITEMS].sort((a, b) => b.updated.localeCompare(a.updated));
    for (const it of sorted) {
      const src = others.find((l) => it.libs.includes(l.id));
      if (!src || seen.has(it.id)) continue;
      seen.add(it.id);
      out.push({ item: it, fromLib: src, alreadyHere: it.libs.includes(libId) });
      if (out.length >= 6) break;
    }
    return out;
  };

  const addToLib = (itemId, libId) => {
    const it = ITEMS.find((x) => x.id === itemId);
    if (!it || it.libs.includes(libId)) return false;
    it.libs.push(libId);
    const lib = libById(libId);
    if (lib) lib.updated = window.KS ? window.KS.TODAY : '2026-12-03';
    return true;
  };

  const removeFromLib = (itemId, libId) => {
    const it = ITEMS.find((x) => x.id === itemId);
    if (!it) return false;
    const idx = it.libs.indexOf(libId);
    if (idx === -1) return false;
    it.libs.splice(idx, 1);
    return true;
  };

  const createItem = (data, libId) => {
    const id = 'ev-' + String(nextEv++).padStart(2, '0');
    const it = {
      id,
      title: data.title.trim(),
      ref: (data.ref || 'Note').trim(),
      type: data.type || 'Document',
      status: data.status || 'Draft',
      classification: data.classification || 'Internal',
      updated: window.KS ? window.KS.TODAY : '2026-12-03',
      owner: data.owner || 'Jennifer Park',
      tags: (data.tags || '').split(',').map((s) => s.trim()).filter(Boolean),
      links: 0,
      libs: libId ? [libId] : [],
      summary: (data.summary || '').trim() || 'Added to the Evidence Library.',
    };
    ITEMS.unshift(it);
    const lib = libId && libById(libId);
    if (lib) lib.updated = it.updated;
    return it;
  };

  const today = () => (window.KS ? window.KS.TODAY : '2026-12-03');
  const logAudit = (lib, what) => {
    if (!lib) return;
    lib.audit = lib.audit || [];
    lib.audit.unshift({ when: today(), who: 'Jennifer Park', what });
    lib.updated = today();
  };

  const createLibrary = (data) => {
    const id = 'lib-' + (nextLib++);
    const lib = {
      id,
      name: data.name.trim(),
      owner: data.owner || 'Jennifer Park',
      classification: data.classification || 'Internal',
      state: 'Live',
      scope: data.scope || 'Workspace',
      template: data.template || 'FSI control verification',
      retention: '7 years — FSI statutory',
      publicHosting: false,
      aiIndexing: true,
      emailIntake: data.emailIntake !== false,
      tags: [],
      updated: today(),
      archived: false,
      desc: (data.desc || '').trim(),
      audit: [{ when: today(), who: 'Jennifer Park', what: 'Created library' }],
    };
    LIBRARIES.unshift(lib);
    return lib;
  };

  const updateLibrary = (libId, patch, reason) => {
    const lib = libById(libId);
    if (!lib) return null;
    if (patch.state) patch.archived = patch.state === 'Archived';
    else if (typeof patch.archived === 'boolean') patch.state = patch.archived ? 'Archived' : 'Live';
    Object.assign(lib, patch);
    logAudit(lib, reason || 'Updated library properties');
    return lib;
  };

  const duplicateLibrary = (libId) => {
    const src = libById(libId);
    if (!src) return null;
    const copy = createLibrary({ name: src.name + ' (Copy)', owner: src.owner, classification: src.classification, scope: src.scope, template: src.template, desc: src.desc });
    ITEMS.forEach((it) => { if (it.libs.includes(libId)) it.libs.push(copy.id); });
    logAudit(copy, `Duplicated from "${src.name}"`);
    return copy;
  };

  const softDeleteLibrary = (libId) => {
    const idx = LIBRARIES.findIndex((l) => l.id === libId);
    if (idx === -1) return false;
    LIBRARIES.splice(idx, 1);
    return true;
  };

  const updateItem = (itemId, patch) => {
    const it = ITEMS.find((x) => x.id === itemId);
    if (!it) return null;
    Object.assign(it, patch);
    if (patch.status || patch.title || patch.summary) {
      it.history = it.history || [];
      const what = patch.status ? `Status set to ${patch.status}` : patch.title ? 'Title updated' : 'Summary updated';
      it.history.unshift({ when: today(), who: 'Jennifer Park', what });
    }
    return it;
  };

  const defaultHistory = (it) => {
    const base = [
      { when: it.updated, who: it.owner, what: it.status === 'Approved' ? 'Approved for use in verifications' : it.status === 'To check' ? 'Flagged for review' : 'Saved as draft' },
      { when: '2026-04-01', who: it.owner, what: 'Added to Evidence Library' },
      { when: '2026-03-28', who: it.owner, what: 'Created evidence item' },
    ];
    if (it.sourceChanged) base.unshift({ when: '2026-10-14', who: 'System', what: it.sourceChanged });
    if (it.links) base.splice(1, 0, { when: '2026-04-10', who: 'Jennifer Park', what: `Linked to ${it.links} verification item${it.links === 1 ? '' : 's'}` });
    return base;
  };

  const fileMeta = (it) => {
    const ref = (it.ref || '').toLowerCase();
    if (/\.(png|jpe?g|gif|webp|tiff?|bmp)$/i.test(ref) || it.type === 'Image') {
      return { format: 'image', fileName: /\./.test(it.ref) ? it.ref : `${it.id}.png`, mime: 'image/png' };
    }
    if (/\.(eml|msg)$/i.test(ref) || it.type === 'Email') {
      const isMsg = /\.msg$/i.test(ref);
      const fileName = /\.(eml|msg)$/i.test(ref) ? it.ref : `${(it.title || it.id).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || it.id}.eml`;
      return {
        format: 'email',
        fileName,
        mime: isMsg ? 'application/vnd.ms-outlook' : 'message/rfc822',
        ext: isMsg ? 'msg' : 'eml',
      };
    }
    if (/\.(docx?|rtf)$/i.test(ref)) {
      return { format: 'word', fileName: /\./.test(it.ref) ? it.ref : `${it.id}.docx`, mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
    }
    if (/\.xlsx?$/i.test(ref)) {
      return { format: 'sheet', fileName: it.ref, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
    }
    if (/\.pdf$/i.test(ref) || it.type === 'Document' || it.type === 'File' || it.type === 'Shared content') {
      const name = /\.pdf$/i.test(ref) ? it.ref : (/\./.test(it.ref) ? it.ref.replace(/\.[^.]+$/, '.pdf') : `${it.id}.pdf`);
      return { format: 'pdf', fileName: name.endsWith('.pdf') ? name : `${name}.pdf`, mime: 'application/pdf' };
    }
    return null;
  };

  const emailPreview = (it, meta) => {
    const body = it.summary || 'No preview content available.';
    const fromEmail = it.owner.includes('@') ? it.owner : `${it.owner.split(' ')[0].toLowerCase()}@example.com`;
    const fromName = it.owner.includes('@') ? it.owner.split('@')[0] : it.owner;
    const dateLabel = it.updated;
    const baseMsg = {
      from: `${fromName} <${fromEmail}>`,
      fromName,
      fromEmail,
      to: 'Compliance team <compliance@example.com>',
      cc: '',
      date: dateLabel,
      subject: it.title,
      body: `${body}\n\nKind regards,\n${fromName}`,
      attachments: [],
    };

    if (it.id === 'ev-04') {
      return {
        kind: 'email',
        fileName: meta.fileName,
        mime: meta.mime,
        ext: meta.ext,
        messages: [
          {
            ...baseMsg,
            from: 'David Olsson <david.olsson@example.com>',
            fromName: 'David Olsson',
            fromEmail: 'david.olsson@example.com',
            to: 'Priya Naidoo <priya.naidoo@example.com>; Compliance team <compliance@example.com>',
            cc: 'Marcus Chen <marcus.chen@example.com>',
            date: '14 Oct 2025, 4:12 pm',
            subject: 'Re: Unit pricing error — remediation plan',
            body: `${body}\n\nProposed member compensation uses the higher of actual loss and 0.1% of account balance, with interest at RBA cash rate + 1%.\n\nPlease confirm Legal can support this approach before we brief the Board.\n\nKind regards,\nDavid`,
            attachments: [
              { name: 'remediation-calc.xlsx', size: '84 KB', kind: 'sheet' },
              { name: 'member-comms-draft.docx', size: '52 KB', kind: 'word' },
            ],
          },
          {
            from: 'Priya Naidoo <priya.naidoo@example.com>',
            fromName: 'Priya Naidoo',
            fromEmail: 'priya.naidoo@example.com',
            to: 'David Olsson <david.olsson@example.com>',
            cc: 'Compliance team <compliance@example.com>',
            date: '14 Oct 2025, 11:40 am',
            subject: 'Re: Unit pricing error — remediation plan',
            body: 'Thanks David — please send the working papers and a one-page summary for Legal. We should also flag CPS 230 operational risk implications.',
            attachments: [],
          },
          {
            from: 'David Olsson <david.olsson@example.com>',
            fromName: 'David Olsson',
            fromEmail: 'david.olsson@example.com',
            to: 'Priya Naidoo <priya.naidoo@example.com>',
            cc: '',
            date: '13 Oct 2025, 5:02 pm',
            subject: 'Unit pricing error — remediation plan',
            body: 'Hi Priya,\n\nWe identified a unit pricing tolerance breach affecting Growth Fund members between 2–6 Oct. Draft remediation plan attached for review.',
            attachments: [{ name: 'unit-pricing-incident-brief.pdf', size: '210 KB', kind: 'pdf' }],
          },
        ],
      };
    }

    if (it.id === 'ev-05') {
      return {
        kind: 'email',
        fileName: meta.fileName,
        mime: meta.mime,
        ext: meta.ext,
        messages: [{
          ...baseMsg,
          from: 'Priya Naidoo <priya.naidoo@example.com>',
          fromName: 'Priya Naidoo',
          fromEmail: 'priya.naidoo@example.com',
          to: 'Legal <legal@example.com>; Product Governance <product.gov@example.com>',
          cc: 'Jennifer Park <jennifer.park@example.com>',
          date: '22 Apr 2026, 9:18 am',
          subject: 'Re: PDS Growth Fund — final sign-off',
          body: `${body}\n\nAll open comments on Fees and Key Facts are resolved. Please treat this as final Legal and Product sign-off for Q2 2026 release.\n\nKind regards,\nPriya`,
          attachments: [
            { name: 'Growth-Fund-PDS-Q2-2026.pdf', size: '1.4 MB', kind: 'pdf' },
            { name: 'sign-off-checklist.xlsx', size: '36 KB', kind: 'sheet' },
          ],
        }],
      };
    }

    if (it.id === 'ev-13') {
      return {
        kind: 'email',
        fileName: meta.fileName,
        mime: meta.mime,
        ext: meta.ext,
        messages: [{
          ...baseMsg,
          from: 'Marcus Chen <marcus.chen@example.com>',
          fromName: 'Marcus Chen',
          fromEmail: 'marcus.chen@example.com',
          to: 'ASIC Markets <markets@asic.gov.au>',
          cc: 'Compliance team <compliance@example.com>',
          date: '18 Apr 2026, 3:44 pm',
          subject: 'Re: ASIC query — target market wording',
          body: `${body}\n\nDistribution conditions for the high-growth option remain limited to advised channels. Attached is the current TMD extract and distributor attestation summary.\n\nRegards,\nMarcus Chen\nCompliance`,
          attachments: [
            { name: 'TMD-extract-high-growth.pdf', size: '320 KB', kind: 'pdf' },
            { name: 'distributor-attestation-q2.pdf', size: '180 KB', kind: 'pdf' },
          ],
        }],
      };
    }

    return {
      kind: 'email',
      fileName: meta.fileName,
      mime: meta.mime,
      ext: meta.ext,
      messages: [{
        ...baseMsg,
        attachments: [{ name: 'email-evidence.pdf', size: '120 KB', kind: 'pdf' }],
      }],
    };
  };

  const defaultPreview = (it) => {
    const body = it.summary || 'No preview content available.';
    const meta = fileMeta(it);

    if (meta && meta.format === 'email') {
      return emailPreview(it, meta);
    }
    if (it.type === 'Web snapshot') {
      return { kind: 'web', url: it.ref.startsWith('http') ? it.ref : `https://${it.ref}`, captured: it.updated, body };
    }
    if (it.type === 'Note') {
      return { kind: 'note', body };
    }
    if (it.type === 'Form') {
      return {
        kind: 'form',
        fields: [
          { label: 'Form reference', value: it.ref },
          { label: 'Submitted by', value: it.owner },
          { label: 'Classification', value: it.classification },
          { label: 'Summary', value: body },
        ],
      };
    }
    if (meta && meta.format === 'sheet') {
      return {
        kind: 'sheet',
        fileName: meta.fileName,
        mime: meta.mime,
        sheets: ['Summary', 'Workings', 'Assumptions'],
        rows: [
          ['Metric', 'Prior', 'Current', 'Delta'],
          ['Management fee', '0.85%', '0.80%', '−0.05%'],
          ['ICR', '1.12%', '1.08%', '−0.04%'],
          ['Transaction costs', '0.18%', '0.16%', '−0.02%'],
        ],
      };
    }
    if (meta && meta.format === 'image') {
      return {
        kind: 'image',
        fileName: meta.fileName,
        mime: meta.mime,
        width: 1200,
        height: 900,
        caption: body,
      };
    }
    if (meta && (meta.format === 'pdf' || meta.format === 'word')) {
      const pages = meta.format === 'pdf' ? 4 : 3;
      return {
        kind: meta.format,
        fileName: meta.fileName,
        mime: meta.mime,
        pages,
        pageContent: Array.from({ length: pages }, (_, i) => ({
          page: i + 1,
          heading: i === 0 ? it.title : (i === 1 ? 'Source & provenance' : i === 2 ? 'Findings & notes' : 'Appendix'),
          text: i === 0
            ? body
            : i === 1
              ? `Reference ${it.ref}. Owned by ${it.owner}. Classification: ${it.classification}. Captured for reuse across verifications and audits.`
              : i === 2
                ? `Linked to ${it.links || 0} verification item${(it.links || 0) === 1 ? '' : 's'}. Tags: ${(it.tags || []).join(', ') || 'none'}.`
                : 'Supporting schedules, sign-off extracts, and related correspondence are attached to this evidence pack.',
        })),
      };
    }
    return {
      kind: 'pdf',
      fileName: `${it.id}.pdf`,
      mime: 'application/pdf',
      pages: 3,
      pageContent: [
        { page: 1, heading: it.title, text: body },
        { page: 2, heading: 'Source & provenance', text: `Reference ${it.ref}. Owned by ${it.owner}.` },
        { page: 3, heading: 'Usage notes', text: `Linked to ${it.links || 0} verification items.` },
      ],
    };
  };

  const enrichItem = (it) => {
    if (!it) return null;
    if (!it.history || !it.history.length) it.history = defaultHistory(it);
    if (!it.preview) it.preview = defaultPreview(it);
    return it;
  };

  const itemById = (id) => enrichItem(ITEMS.find((x) => x.id === id) || null);

  const stats = () => {
    const totalLibs = LIBRARIES.length;
    const liveLibs = LIBRARIES.filter((l) => l.state === 'Live').length;
    const roLibs = LIBRARIES.filter((l) => l.state === 'Read-only').length;
    const archLibs = LIBRARIES.filter((l) => l.state === 'Archived').length;
    const heldLibs = LIBRARIES.filter((l) => l.state === 'Read-only').length;
    const aiLibs = LIBRARIES.filter((l) => l.aiIndexing && l.state !== 'Archived').length;
    const pubLibIds = new Set(LIBRARIES.filter((l) => l.publicHosting).map((l) => l.id));
    const pubLibs = pubLibIds.size;
    const pubItems = ITEMS.filter((i) => i.status === 'Approved' && i.libs.some((id) => pubLibIds.has(id))).length;
    const totalLinks = ITEMS.reduce((s, i) => s + (i.links || 0), 0);
    const stale = ITEMS.filter((i) => !!i.sourceChanged || !i.links).length;
    return { total: ITEMS.length, totalLibs, liveLibs, roLibs, archLibs, heldLibs, aiLibs, pubLibs, pubItems, totalLinks, stale };
  };

  window.KSEvidence = {
    TYPES, TYPE_ICON, ITEMS,
    libraries, libById, itemsIn, otherLibs, recentElsewhere, itemById, enrichItem,
    addToLib, removeFromLib, createItem, createLibrary, updateLibrary, duplicateLibrary, softDeleteLibrary, updateItem, stats,
  };
})();

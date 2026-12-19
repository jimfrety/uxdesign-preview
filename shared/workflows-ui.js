/* Objective Keystone prototype — My Tasks & Workflow Manager (Admin) */
(function () {
  'use strict';

  const ME = 'Jennifer Park';
  const esc = (s) => KS.esc(s == null ? '' : s);
  const icon = (n, sz = 18, cls = '') => KS.icon(n, sz, cls);
  const chip = (l, k) => KS.chip(l, k);
  const avatar = (n, sz = 'w-6 h-6') => KS.avatar(n, sz);

  const STATUS_META = {
    pending: { label: 'Action required', chip: 'warning', icon: 'pending_actions' },
    in_progress: { label: 'In progress', chip: 'info', icon: 'play_circle' },
    paused: { label: 'Paused', chip: 'paused', icon: 'pause_circle' },
    completed: { label: 'Completed', chip: 'success', icon: 'check_circle' },
    rejected: { label: 'Returned', chip: 'error', icon: 'undo' },
  };

  const TASK_EXEC_META = {
    not_started: { label: 'NOT STARTED', chip: 'paused', icon: 'radio_button_unchecked' },
    in_progress: { label: 'IN PROGRESS', chip: 'info', icon: 'play_circle' },
    completed: { label: 'COMPLETED', chip: 'success', icon: 'check_circle' },
    rejected: { label: 'REJECTED', chip: 'error', icon: 'block' },
    paused: { label: 'PAUSED', chip: 'paused', icon: 'pause_circle' },
  };

  const SYSTEM_ACTIONS = [
    { id: 'start_children', label: 'Start children workflow', desc: 'Triggers linked child content workflows automatically.' },
    { id: 'lock_content', label: 'Lock content for sign-off', desc: 'Prevents further edits while final approval runs.' },
    { id: 'run_verification', label: 'Run verification check', desc: 'Validates evidence and compliance checks before approval.' },
    { id: 'notify_owners', label: 'Notify document owners', desc: 'Sends digest notification to assigned owners.' },
    { id: 'unlock_content', label: 'Unlock content', desc: 'Releases editing lock if returned for rework.' },
    { id: 'publish_portal', label: 'Publish to portal', desc: 'Publishes approved snapshot to the target channel.' },
  ];

  const SYSTEM_ACTION_PARAMS = {
    start_children: [
      { key: 'childTemplate', label: 'Child workflow template', type: 'select', options: ['Content Item Change Approval', 'Fund Factsheet Data Verification', 'TMD Periodic Compliance Check'], def: 'Content Item Change Approval' },
      { key: 'scope', label: 'Target child scope', type: 'select', options: ['All linked content items', 'Modified items only', 'Items with open flags'], def: 'Modified items only' },
      { key: 'waitForAll', label: 'Wait for all child workflows to complete', type: 'checkbox', def: true },
    ],
    lock_content: [
      { key: 'lockLevel', label: 'Lock level', type: 'select', options: ['Read-only (no edits)', 'Review notes only', 'Metadata only'], def: 'Read-only (no edits)' },
      { key: 'allowAdminOverride', label: 'Allow workflow admins to unlock', type: 'checkbox', def: true },
      { key: 'lockReason', label: 'Lock banner message', type: 'text', def: 'Locked pending executive sign-off' },
    ],
    run_verification: [
      { key: 'ruleset', label: 'Verification ruleset', type: 'select', options: ['ASIC RG 97 & Fees', 'Corporations Act s1013D', 'Evidence & Citations Complete', 'All mandatory checks'], def: 'All mandatory checks' },
      { key: 'failOnWarning', label: 'Treat warnings as failure', type: 'checkbox', def: false },
      { key: 'timeoutSec', label: 'Timeout (seconds)', type: 'number', def: 60 },
    ],
    notify_owners: [
      { key: 'channel', label: 'Delivery channel', type: 'select', options: ['Email + In-app', 'In-app notification only', 'Digest summary'], def: 'Email + In-app' },
      { key: 'recipients', label: 'Recipient group', type: 'select', options: ['Document owners', 'Assigned reviewers', 'Compliance team', 'All stakeholders'], def: 'Document owners' },
      { key: 'subject', label: 'Subject line', type: 'text', def: 'Workflow update: action required' },
    ],
    unlock_content: [
      { key: 'notifyEditors', label: 'Notify content authors on unlock', type: 'checkbox', def: true },
      { key: 'clearApprovals', label: 'Reset prior approvals on rework', type: 'checkbox', def: false },
    ],
    publish_portal: [
      { key: 'targetChannel', label: 'Publication channel', type: 'select', options: ['Public Investor Portal', 'Adviser IDPS Portal', 'Internal Staging Preview'], def: 'Public Investor Portal' },
      { key: 'outputFormat', label: 'Snapshot format', type: 'select', options: ['PDF + Web HTML', 'PDF only', 'Web HTML only'], def: 'PDF + Web HTML' },
      { key: 'autoArchive', label: 'Archive previous live version', type: 'checkbox', def: true },
    ],
  };

  const STAKEHOLDERS = [
    { id: 'retail-acc', name: 'Retail — Accumulation', minInv: '$5,000', channel: 'direct investors and advisers', clause: 'Minimum initial investment is $5,000. Cooling-off rights apply for 14 days.' },
    { id: 'retail-pen', name: 'Retail — Pension', minInv: '$20,000', channel: 'retirement income members', clause: 'Pension payments are made monthly or quarterly from your account balance.' },
    { id: 'wholesale', name: 'Wholesale — Institutional', minInv: '$500,000', channel: 'wholesale and institutional clients', clause: 'Wholesale investors are not entitled to a 14-day cooling-off period under the Corporations Act.' },
    { id: 'adviser', name: 'Adviser — Platform', minInv: '$10,000', channel: 'licensed financial advisers via IDPS platforms', clause: 'Platform administration fees are charged separately by your IDPS operator.' },
  ];

  const ROLES = ['Jennifer Park', 'Sarah Chen', 'Michael Torres', 'Priya Nair', 'Legal team', 'Compliance team', 'Product Governance'];

  const ASSIGNEE_DIRECTORY = [
    { name: 'Sarah Chen', kind: 'user', role: 'Executive Sponsor' },
    { name: 'Jennifer Park', kind: 'user', role: 'Senior Legal Counsel' },
    { name: 'Priya Nair', kind: 'user', role: 'Product Manager' },
    { name: 'Michael Torres', kind: 'user', role: 'Investment Analyst' },
    { name: 'David Kim', kind: 'user', role: 'Compliance Officer' },
    { name: 'Liam O’Connor', kind: 'user', role: 'Content Author' },
    { name: 'Legal team', kind: 'group', members: 6, role: 'Group · 6 members' },
    { name: 'Compliance team', kind: 'group', members: 8, role: 'Group · 8 members' },
    { name: 'Product Governance', kind: 'group', members: 5, role: 'Group · 5 members' },
    { name: 'Investment Committee', kind: 'group', members: 4, role: 'Group · 4 members' },
    { name: 'Risk & Assurance', kind: 'group', members: 7, role: 'Group · 7 members' },
  ];

  const isAdmin = () => { try { return (localStorage.getItem('ks.verif.role') || 'admin') === 'admin'; } catch (e) { return true; } };

  const S = {
    tab: 'tasks',           // 'tasks' | 'manager'
    // My Tasks state
    taskFilter: 'all',      // 'all' | 'pending' | 'in_progress' | 'paused' | 'completed'
    taskType: 'all',        // 'all' | 'document' | 'content'
    taskQuery: '',
    taskSort: 'urgency',    // 'urgency' | 'due' | 'title'
    taskGroup: 'none',      // 'none' | 'workflow' | 'status' | 'pkg' | 'doc'
    taskFltOpen: false,
    taskGrpOpen: new Set(),
    selectedTaskId: 't-101',
    detailTab: 'preview',   // 'preview' | 'activity'
    viewMode: 'item',       // 'item' | 'doc'
    previewAs: 'retail-acc',
    relatedDocIdx: 0,
    queueOpen: true,
    detailsOpen: true,
    rightTab: 'details',    // 'details' | 'progress' | 'activity'
    queueW: Number(localStorage.getItem('kswf.wL')) || 340,
    detailsW: Number(localStorage.getItem('kswf.wR')) || 320,
    // Workflow Manager state
    mgrView: 'templates',   // 'templates' | 'instances'
    tplQuery: '',
    tplType: 'all',         // 'all' | 'document' | 'content'
    tplAuto: 'all',         // 'all' | 'yes' | 'no'
    editingTplId: null,     // null = templates list, string = visual builder
    selectedNodeId: null,
    builderZoom: 100,
    // Running instances state
    instQuery: '',
    instStatus: 'all',      // 'all' | 'in_progress' | 'paused' | 'completed' | 'overdue'
    instTpl: 'all',
    selectedInstanceId: null,

    templates: [
      {
        id: 'tpl-356',
        code: '356',
        title: 'PDS & Fact Sheet Sign-off',
        description: 'Standard legal, compliance, and product sign-off flow for regulated disclosure documents.',
        contentType: 'document',
        autoApply: true,
        activeInstances: 14,
        updatedAt: '08 Dec 2026',
        updatedBy: 'Jennifer Park',
        nodes: [
          { id: 'n-start', type: 'start', name: 'Start' },
          { id: 'n-1', type: 'human', name: 'Author draft & self-check', assignees: ['Priya Nair'], slaDays: 3, instructions: 'Confirm quarterly performance figures, fee tables, and investment commentary are updated.', onComplete: 'n-2', onReject: '' },
          { id: 'n-2', type: 'system', name: 'Start children workflow', action: 'start_children', onComplete: 'n-3', onReject: '' },
          { id: 'n-3', type: 'human', name: 'Legal & compliance review', assignees: ['Jennifer Park', 'Legal team'], slaDays: 2, instructions: 'Verify Corporations Act s1013D disclosures, eligibility wording, and ASIC RG 97 fee accuracy.', onComplete: 'n-4', onReject: 'n-1' },
          { id: 'n-4', type: 'system', name: 'Lock content for sign-off', action: 'lock_content', onComplete: 'n-5', onReject: '' },
          { id: 'n-5', type: 'human', name: 'Executive final approval', assignees: ['Sarah Chen'], slaDays: 1, instructions: 'Final release sign-off before publication to investor portal.', onComplete: 'n-6', onReject: 'n-3' },
          { id: 'n-6', type: 'system', name: 'Publish to portal', action: 'publish_portal', onComplete: '', onReject: '' },
        ],
      },
      {
        id: 'tpl-357',
        code: '357',
        title: 'Content Item Legal Review',
        description: 'Fast-track review workflow for individual reusable content blocks and clauses.',
        contentType: 'content',
        autoApply: true,
        activeInstances: 28,
        updatedAt: '05 Dec 2026',
        updatedBy: 'Sarah Chen',
        nodes: [
          { id: 'n-start', type: 'start', name: 'Start' },
          { id: 'n-1', type: 'human', name: 'SME content update', assignees: ['Michael Torres'], slaDays: 2, instructions: 'Update clause wording and attach supporting evidence.', onComplete: 'n-2', onReject: '' },
          { id: 'n-2', type: 'system', name: 'Run verification check', action: 'run_verification', onComplete: 'n-3', onReject: '' },
          { id: 'n-3', type: 'human', name: 'Legal sign-off', assignees: ['Jennifer Park'], slaDays: 2, instructions: 'Approve wording changes against regulatory policy.', onComplete: '', onReject: 'n-1' },
        ],
      },
      {
        id: 'tpl-358',
        code: '358',
        title: 'Target Market Determination (TMD) Annual Review',
        description: 'Multi-stage DDO governance review with risk, product, and board sign-off.',
        contentType: 'document',
        autoApply: false,
        activeInstances: 6,
        updatedAt: '01 Dec 2026',
        updatedBy: 'Michael Torres',
        nodes: [
          { id: 'n-start', type: 'start', name: 'Start' },
          { id: 'n-1', type: 'human', name: 'Product suitability review', assignees: ['Product Governance'], slaDays: 5, instructions: 'Review distribution conditions and review triggers.', onComplete: 'n-2', onReject: '' },
          { id: 'n-2', type: 'human', name: 'Compliance attestation', assignees: ['Compliance team', 'Jennifer Park'], slaDays: 3, instructions: 'Confirm DDO obligations and evidence library links.', onComplete: 'n-3', onReject: 'n-1' },
          { id: 'n-3', type: 'system', name: 'Notify document owners', action: 'notify_owners', onComplete: '', onReject: '' },
        ],
      },
      {
        id: 'tpl-359',
        code: '359',
        title: 'Fee Table & Performance Data Check',
        description: 'Automated data verification followed by finance sign-off for reusable tables.',
        contentType: 'content',
        autoApply: false,
        activeInstances: 9,
        updatedAt: '27 Nov 2026',
        updatedBy: 'Priya Nair',
        nodes: [
          { id: 'n-start', type: 'start', name: 'Start' },
          { id: 'n-1', type: 'system', name: 'Run verification check', action: 'run_verification', onComplete: 'n-2', onReject: '' },
          { id: 'n-2', type: 'human', name: 'Finance data approval', assignees: ['Jennifer Park', 'Michael Torres'], slaDays: 2, instructions: 'Reconcile ICR, buy/sell spread, and 1Y/3Y/5Y returns against fund accounting.', onComplete: '', onReject: 'n-1' },
        ],
      },
    ],

    tasks: [
      {
        id: 't-101',
        title: 'Legal & compliance review',
        itemTitle: 'MyOrg Monthly Fact Sheet Foundation Document',
        itemType: 'document',
        itemId: '1687449',
        version: 'v0.11',
        createdOn: '04 Dec 2026',
        due: '2026-12-08', // Overdue relative to Dec 10
        status: 'in_progress',
        templateId: 'tpl-356',
        templateTitle: 'PDS & Fact Sheet Sign-off',
        pkg: 'Q4 Retail Disclosure Roll',
        stepIndex: 3,
        instructions: 'Verify Corporations Act s1013D disclosure obligations, eligibility wording in “About Us”, and ASIC RG 97 fee table consistency before locking for Executive sign-off.',
        assignees: [
          { name: 'Jennifer Park', status: 'in_progress' },
          { name: 'Priya Nair', status: 'completed' },
        ],
        previewHtml: `
          <div class="flex flex-wrap items-center gap-1.5 pb-md mb-md border-b border-light-outline-subtle text-label-sm">
            <span class="text-light-on-surface-muted mr-1">Jump to:</span>
            <a href="#prev-s1" class="px-sm py-0.5 rounded-sm bg-light-surface-subtle hover:bg-light-primary-container hover:text-light-primary text-light-on-surface-variant">1. About the fund</a>
            <a href="#prev-s2" class="px-sm py-0.5 rounded-sm bg-light-surface-subtle hover:bg-light-primary-container hover:text-light-primary text-light-on-surface-variant">2. Asset allocation</a>
            <a href="#prev-s3" class="px-sm py-0.5 rounded-sm bg-light-surface-subtle hover:bg-light-primary-container hover:text-light-primary text-light-on-surface-variant">3. Fees &amp; costs</a>
            <a href="#prev-s4" class="px-sm py-0.5 rounded-sm bg-light-surface-subtle hover:bg-light-primary-container hover:text-light-primary text-light-on-surface-variant">4. Risks &amp; eligibility</a>
            <a href="#prev-s5" class="px-sm py-0.5 rounded-sm bg-light-surface-subtle hover:bg-light-primary-container hover:text-light-primary text-light-on-surface-variant">5. Performance</a>
          </div>
          <div class="space-y-6 text-body-md text-light-on-surface leading-relaxed">
            <section id="prev-s1">
              <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-1">Section 1 · About the fund</div>
              <h3 class="text-title-md font-semibold text-light-on-surface mb-2">About Us</h3>
              <p class="text-body-sm text-light-on-surface-variant mb-3">MyOrg has managed money for Australian and New Zealand investors since 2004. <span class="px-1.5 py-0.5 rounded bg-light-info-container text-light-on-info-container text-label-sm">« Investment Name »</span> is one of our diversified options, designed for investors who want a steady return without needing to choose individual investments.</p>
              <p class="text-body-sm text-light-on-surface-variant">This fact sheet is updated every month. It shows how the fund is invested, what it costs and how it has performed. Information is general in nature and does not take into account your personal objectives, financial situation or needs.</p>
            </section>
            <section id="prev-s2" class="pt-4 border-t border-light-outline-subtle">
              <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-1">Section 2 · Strategy</div>
              <h3 class="text-title-md font-semibold text-light-on-surface mb-2">Investment strategy &amp; asset allocation</h3>
              <p class="text-body-sm text-light-on-surface-variant mb-3">The option invests in a diversified mix of growth assets (Australian and international equities, listed property and infrastructure) and defensive assets (investment-grade fixed interest and cash). Target growth/defensive split is 70% / 30%, rebalanced monthly within ±5% tolerance bands.</p>
              <table class="w-full text-body-sm border-collapse">
                <thead><tr class="border-b border-light-outline-subtle text-left text-label-sm text-light-on-surface-muted"><th class="py-1.5">Asset class</th><th class="py-1.5">Target (%)</th><th class="py-1.5">Range (%)</th><th class="py-1.5">Actual 30 Nov</th></tr></thead>
                <tbody class="divide-y divide-light-outline-subtle">
                  <tr><td class="py-1.5">Australian equities</td><td class="py-1.5 tabular-nums">30%</td><td class="py-1.5 tabular-nums">20–40%</td><td class="py-1.5 tabular-nums font-medium">31.2%</td></tr>
                  <tr><td class="py-1.5">International equities</td><td class="py-1.5 tabular-nums">32%</td><td class="py-1.5 tabular-nums">22–42%</td><td class="py-1.5 tabular-nums font-medium">31.8%</td></tr>
                  <tr><td class="py-1.5">Property &amp; infrastructure</td><td class="py-1.5 tabular-nums">8%</td><td class="py-1.5 tabular-nums">0–15%</td><td class="py-1.5 tabular-nums font-medium">7.6%</td></tr>
                  <tr><td class="py-1.5">Fixed interest</td><td class="py-1.5 tabular-nums">22%</td><td class="py-1.5 tabular-nums">15–35%</td><td class="py-1.5 tabular-nums font-medium">21.9%</td></tr>
                  <tr><td class="py-1.5">Cash</td><td class="py-1.5 tabular-nums">8%</td><td class="py-1.5 tabular-nums">2–15%</td><td class="py-1.5 tabular-nums font-medium">7.5%</td></tr>
                </tbody>
              </table>
            </section>
            <section id="prev-s3" class="pt-4 border-t border-light-outline-subtle">
              <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-1">Section 3 · ASIC RG 97</div>
              <h3 class="text-title-md font-semibold text-light-on-surface mb-2">Fees &amp; costs</h3>
              <p class="text-body-sm text-light-on-surface-variant mb-2">The management fees and costs for this option are <b>0.68% p.a.</b> of the net asset value, comprising an investment management fee of 0.55% p.a. and estimated indirect costs of 0.13% p.a. Buy/sell spread is +0.12% / -0.12%.</p>
              <div class="rounded-sm bg-light-surface-subtle border border-light-outline-subtle p-sm text-body-sm">
                <p class="font-semibold text-light-on-surface mb-1">Key compliance checks linked</p>
                <ul class="list-disc pl-5 text-light-on-surface-variant space-y-0.5">
                  <li>Corporations Act s1013D eligibility wording updated (v0.4)</li>
                  <li>ASIC RG 97 Fees &amp; Costs breakdown reconciled against Q4 schedule</li>
                </ul>
              </div>
            </section>
            <section id="prev-s4" class="pt-4 border-t border-light-outline-subtle">
              <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-1">Section 4 · Corporations Act s1013D</div>
              <h3 class="text-title-md font-semibold text-light-on-surface mb-2">Risks &amp; investor eligibility</h3>
              <p class="text-body-sm text-light-on-surface-variant">All investments carry risk. Different strategies may carry different levels of risk, depending on the assets that make up the strategy. Assets with the highest long-term returns may also have the highest level of short-term risk. Eligibility is restricted to Australian and New Zealand residents who receive the Product Disclosure Statement in Australia or New Zealand.</p>
            </section>
            <section id="prev-s5" class="pt-4 border-t border-light-outline-subtle">
              <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-1">Section 5 · Returns</div>
              <h3 class="text-title-md font-semibold text-light-on-surface mb-2">Performance &amp; market commentary</h3>
              <p class="text-body-sm text-light-on-surface-variant">Over the quarter to 30 November 2026, the fund returned <b>+2.45%</b> net of fees against the benchmark return of +2.18%, supported by overweight positions in domestic financials and global quality equities. Past performance is not a reliable indicator of future performance.</p>
            </section>
          </div>`,
        activity: [
          { by: 'Priya Nair', when: '09 Dec 2026, 14:22', text: 'Completed Author draft & self-check and handed over for Legal review.' },
          { by: 'System', when: '09 Dec 2026, 14:23', text: 'Ran system step “Start children workflow” (3 child content items triggered).' },
          { by: 'Jennifer Park', when: '10 Dec 2026, 09:15', text: 'Started review. Checking eligibility wording against s1013D notes.' },
        ],
      },
      {
        id: 't-102',
        title: 'Legal sign-off',
        itemTitle: 'Fees & Costs — RG 97 Disclosure Clause',
        itemType: 'content',
        itemId: '16666',
        version: 'v1.4',
        createdOn: '07 Dec 2026',
        due: '2026-12-11',
        status: 'pending',
        templateId: 'tpl-357',
        templateTitle: 'Content Item Legal Review',
        pkg: 'Q4 Retail Disclosure Roll',
        stepIndex: 3,
        instructions: 'Review updated management fee & indirect cost ratio wording. Approve to release clause for inclusion across 12 retail fact sheets.',
        relatedDocs: [
          { title: 'MyOrg Monthly Fact Sheet Foundation Document', before: 'Section 2 · Investment strategy & asset allocation — Target growth/defensive split is 70% / 30%, rebalanced monthly within ±5% tolerance bands.', after: 'Section 4 · Risks & investor eligibility — All investments carry risk. Different strategies may carry different levels of risk.' },
          { title: 'MyOrg Balanced Fund Product Disclosure Statement', before: 'Section 5 · How we invest your money — Diversified growth portfolio managed for medium-to-long-term investors.', after: 'Section 7 · How to apply — Applications can be lodged online or through your financial adviser.' },
        ],
        assignees: [
          { name: 'Jennifer Park', status: 'pending' },
        ],
        previewHtml: `
          <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-xs">Reusable content · Clause #16666</div>
          <h3 class="text-title-md font-semibold text-light-on-surface mb-xs">Management fees and costs</h3>
          <p class="text-body-sm text-light-on-surface-variant leading-relaxed mb-sm">The management fees and costs for the Balanced Growth option are <b>0.68% p.a.</b> of the net asset value of the fund, comprising an investment management fee of 0.55% p.a. and estimated indirect costs of 0.13% p.a.</p>
          <p class="text-label-sm text-light-on-surface-muted">Used in 12 active documents · Verification status: Verified</p>`,
        activity: [
          { by: 'Michael Torres', when: '08 Dec 2026, 16:40', text: 'Updated ICR figure from 0.14% to 0.13% per FY26 Q4 fund accounting sign-off.' },
          { by: 'System', when: '08 Dec 2026, 16:41', text: 'Verification check passed automatically (2/2 evidence links valid).' },
        ],
      },
      {
        id: 't-103',
        title: 'Compliance attestation',
        itemTitle: 'MyOrg Balanced Fund — Target Market Determination',
        itemType: 'document',
        itemId: '1701042',
        version: 'v2.1',
        createdOn: '02 Dec 2026',
        due: '2026-12-15',
        status: 'pending',
        templateId: 'tpl-358',
        templateTitle: 'Target Market Determination (TMD) Annual Review',
        pkg: 'FY26 Annual Governance',
        stepIndex: 2,
        instructions: 'Confirm distribution conditions, complaint reporting thresholds, and review triggers align with the 2026 DDO policy update.',
        assignees: [
          { name: 'Jennifer Park', status: 'pending' },
          { name: 'Sarah Chen', status: 'in_progress' },
        ],
        previewHtml: `
          <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-xs">TMD · Annual governance review</div>
          <h3 class="text-title-md font-semibold text-light-on-surface mb-xs">Target Market Summary</h3>
          <p class="text-body-sm text-light-on-surface-variant leading-relaxed">This product is likely to be appropriate for consumers seeking capital growth with a medium-to-high risk/return profile and an investment timeframe of at least 5 years.</p>`,
        activity: [
          { by: 'Sarah Chen', when: '06 Dec 2026, 11:05', text: 'Product suitability review completed with minor wording adjustments.' },
        ],
      },
      {
        id: 't-104',
        title: 'Finance data approval',
        itemTitle: 'Q4 Performance & Asset Allocation Table',
        itemType: 'content',
        itemId: '1698810',
        version: 'v0.9',
        createdOn: '03 Dec 2026',
        due: '2026-12-18',
        status: 'paused',
        templateId: 'tpl-359',
        templateTitle: 'Fee Table & Performance Data Check',
        pkg: 'Q4 Retail Disclosure Roll',
        stepIndex: 2,
        instructions: 'Paused awaiting final November benchmark index feed from custodian. Resume once data view refresh completes.',
        relatedDocs: [
          { title: 'MyOrg Monthly Fact Sheet Foundation Document', before: 'Section 4 · Risks & investor eligibility — Eligibility is restricted to Australian and New Zealand residents.', after: 'Section 6 · Contact & enquiries — For further information call 1800 555 019 or visit myorg.com.au.' },
          { title: 'Q4 Institutional Investment Report', before: 'Executive Summary — Global equity markets posted broad gains through November 2026.', after: 'Appendix A · Benchmark methodology and index attribution.' },
        ],
        assignees: [
          { name: 'Jennifer Park', status: 'paused' },
          { name: 'Michael Torres', status: 'paused' },
        ],
        previewHtml: `
          <div class="text-label-sm uppercase tracking-wider text-brand-teal font-semibold mb-xs">Data-linked content · Table #1698810</div>
          <h3 class="text-title-md font-semibold text-light-on-surface mb-xs">Performance to 30 November 2026</h3>
          <table class="w-full text-body-sm border-collapse">
            <thead><tr class="border-b border-light-outline-subtle text-left text-label-sm text-light-on-surface-muted"><th class="py-1">Period</th><th class="py-1">Fund (%)</th><th class="py-1">Benchmark (%)</th></tr></thead>
            <tbody class="divide-y divide-light-outline-subtle">
              <tr><td class="py-1">1 Year</td><td class="py-1 tabular-nums">8.42%</td><td class="py-1 tabular-nums">7.95%</td></tr>
              <tr><td class="py-1">3 Years p.a.</td><td class="py-1 tabular-nums">6.81%</td><td class="py-1 tabular-nums">6.40%</td></tr>
              <tr><td class="py-1">5 Years p.a.</td><td class="py-1 tabular-nums">7.15%</td><td class="py-1 tabular-nums">6.88%</td></tr>
            </tbody>
          </table>`,
        activity: [
          { by: 'Michael Torres', when: '05 Dec 2026, 10:12', text: 'Paused workflow while waiting for updated custodian benchmark feed.' },
        ],
      },
      {
        id: 't-105',
        title: 'Executive final approval',
        itemTitle: 'MyOrg Cash Option — Q4 Fact Sheet',
        itemType: 'document',
        itemId: '1685120',
        version: 'v1.0',
        createdOn: '29 Nov 2026',
        due: '2026-12-06',
        status: 'completed',
        templateId: 'tpl-356',
        templateTitle: 'PDS & Fact Sheet Sign-off',
        pkg: 'Q4 Retail Disclosure Roll',
        stepIndex: 5,
        instructions: 'Final release approval completed and published to investor portal.',
        assignees: [
          { name: 'Jennifer Park', status: 'completed' },
        ],
        previewHtml: `
          <div class="text-label-sm uppercase tracking-wider text-light-success font-semibold mb-xs">Published · v1.0</div>
          <h3 class="text-title-md font-semibold text-light-on-surface mb-xs">MyOrg Cash Option — Q4 Fact Sheet</h3>
          <p class="text-body-sm text-light-on-surface-variant leading-relaxed">Approved and published on 06 Dec 2026. All 6 workflow steps completed with zero exceptions.</p>`,
        activity: [
          { by: 'Jennifer Park', when: '06 Dec 2026, 15:08', text: 'Approved final release.' },
          { by: 'System', when: '06 Dec 2026, 15:09', text: 'Published to portal automatically.' },
        ],
      },
    ],

    instances: [
      {
        id: 'wf-9128', instanceKey: 'PDSFactSheetSignoff1475644807847', contentId: '1687449',
        docTitle: 'MyOrg Monthly Fact Sheet Foundation Document', contentType: 'document', contentState: 'in_progress',
        templateId: 'tpl-356', templateTitle: 'PDS & Fact Sheet Sign-off', appliedMode: 'auto',
        currentStep: 'Legal & compliance review', stepNum: 3, totalSteps: 6, status: 'in_progress',
        due: '2026-12-08', owner: 'Jennifer Park', createdAt: '04 Dec 2026', createdBy: 'Priya Nair',
        startedAt: '04 Dec 2026, 09:14:22', endedAt: null, duration: '6d 4h', workTime: '5h 20m',
        tasks: [
          { name: 'Author draft & self-check', type: 'human', status: 'completed', created: '04 Dec 2026, 09:14:22', started: '04 Dec 2026, 09:14:22', ended: '05 Dec 2026, 11:02:18', workTime: '2h 10m', duration: '1d 1h', onReject: '' },
          { name: 'Start children workflow', type: 'system', status: 'completed', created: '05 Dec 2026, 11:02:18', started: '05 Dec 2026, 11:02:18', ended: '05 Dec 2026, 11:02:41', workTime: '0s', duration: '23s', onReject: '' },
          { name: 'Legal & compliance review', type: 'human', status: 'in_progress', created: '05 Dec 2026, 11:02:41', started: '05 Dec 2026, 14:20:05', ended: null, workTime: '3h 10m', duration: '4d 20h', onReject: 'Author draft & self-check' },
          { name: 'Lock content for sign-off', type: 'system', status: 'not_started', created: null, started: null, ended: null, workTime: '—', duration: '—', onReject: '' },
          { name: 'Executive final approval', type: 'human', status: 'not_started', created: null, started: null, ended: null, workTime: '—', duration: '—', onReject: 'Legal & compliance review' },
          { name: 'Publish to portal', type: 'system', status: 'not_started', created: null, started: null, ended: null, workTime: '—', duration: '—', onReject: '' },
        ],
      },
      {
        id: 'wf-9127', instanceKey: 'ContentItemLegalReview1475644811022', contentId: '1702104',
        docTitle: 'Fees & Costs — RG 97 Disclosure Clause', contentType: 'content', contentState: 'in_progress',
        templateId: 'tpl-357', templateTitle: 'Content Item Legal Review', appliedMode: 'manual',
        currentStep: 'Legal sign-off', stepNum: 3, totalSteps: 3, status: 'in_progress',
        due: '2026-12-11', owner: 'Jennifer Park', createdAt: '07 Dec 2026', createdBy: 'Michael Torres',
        startedAt: '07 Dec 2026, 10:05:11', endedAt: null, duration: '3d 2h', workTime: '1h 45m',
        tasks: [
          { name: 'SME content update', type: 'human', status: 'completed', created: '07 Dec 2026, 10:05:11', started: '07 Dec 2026, 10:05:11', ended: '08 Dec 2026, 16:40:00', workTime: '1h 05m', duration: '1d 6h', onReject: '' },
          { name: 'Run verification check', type: 'system', status: 'completed', created: '08 Dec 2026, 16:40:00', started: '08 Dec 2026, 16:40:00', ended: '08 Dec 2026, 16:40:12', workTime: '0s', duration: '12s', onReject: '' },
          { name: 'Legal sign-off', type: 'human', status: 'in_progress', created: '08 Dec 2026, 16:40:12', started: '09 Dec 2026, 09:15:00', ended: null, workTime: '40m', duration: '1d 18h', onReject: 'SME content update' },
        ],
      },
      {
        id: 'wf-9126', instanceKey: 'TMDAnnualReview1475644813340', contentId: '1698801',
        docTitle: 'MyOrg Balanced Fund — Target Market Determination', contentType: 'document', contentState: 'in_progress',
        templateId: 'tpl-358', templateTitle: 'Target Market Determination (TMD) Annual Review', appliedMode: 'auto',
        currentStep: 'Compliance attestation', stepNum: 2, totalSteps: 3, status: 'in_progress',
        due: '2026-12-15', owner: 'Sarah Chen', createdAt: '02 Dec 2026', createdBy: 'Sarah Chen',
        startedAt: '02 Dec 2026, 08:30:00', endedAt: null, duration: '8d 4h', workTime: '2h 05m',
        tasks: [
          { name: 'Product suitability review', type: 'human', status: 'completed', created: '02 Dec 2026, 08:30:00', started: '02 Dec 2026, 08:30:00', ended: '06 Dec 2026, 17:00:00', workTime: '1h 30m', duration: '4d 8h', onReject: '' },
          { name: 'Compliance attestation', type: 'human', status: 'in_progress', created: '06 Dec 2026, 17:00:00', started: '08 Dec 2026, 11:20:00', ended: null, workTime: '35m', duration: '3d 20h', onReject: 'Product suitability review' },
          { name: 'Notify document owners', type: 'system', status: 'not_started', created: null, started: null, ended: null, workTime: '—', duration: '—', onReject: '' },
        ],
      },
      {
        id: 'wf-9125', instanceKey: 'FeeTablePerfDataCheck1475644815512', contentId: '1710022',
        docTitle: 'Q4 Performance & Asset Allocation Table', contentType: 'content', contentState: 'paused',
        templateId: 'tpl-359', templateTitle: 'Fee Table & Performance Data Check', appliedMode: 'manual',
        currentStep: 'Finance data approval', stepNum: 2, totalSteps: 2, status: 'paused',
        due: '2026-12-18', owner: 'Michael Torres', createdAt: '03 Dec 2026', createdBy: 'Michael Torres',
        startedAt: '03 Dec 2026, 13:12:40', endedAt: null, duration: '7d 0h', workTime: '55m',
        tasks: [
          { name: 'Run verification check', type: 'system', status: 'completed', created: '03 Dec 2026, 13:12:40', started: '03 Dec 2026, 13:12:40', ended: '03 Dec 2026, 13:12:58', workTime: '0s', duration: '18s', onReject: '' },
          { name: 'Finance data approval', type: 'human', status: 'paused', created: '03 Dec 2026, 13:12:58', started: '04 Dec 2026, 10:00:00', ended: null, workTime: '55m', duration: '6d 23h', onReject: 'Run verification check' },
        ],
      },
      {
        id: 'wf-9124', instanceKey: 'PDSFactSheetSignoff1475644809101', contentId: '1681200',
        docTitle: 'MyOrg Cash Option — Q4 Fact Sheet', contentType: 'document', contentState: 'completed',
        templateId: 'tpl-356', templateTitle: 'PDS & Fact Sheet Sign-off', appliedMode: 'auto',
        currentStep: 'Publish to portal', stepNum: 6, totalSteps: 6, status: 'completed',
        due: '2026-12-06', owner: 'Jennifer Park', createdAt: '29 Nov 2026', createdBy: 'Priya Nair',
        startedAt: '29 Nov 2026, 10:00:00', endedAt: '06 Dec 2026, 15:09:12', duration: '7d 5h', workTime: '6h 40m',
        tasks: [
          { name: 'Author draft & self-check', type: 'human', status: 'completed', created: '29 Nov 2026, 10:00:00', started: '29 Nov 2026, 10:00:00', ended: '01 Dec 2026, 12:00:00', workTime: '2h 00m', duration: '2d 2h', onReject: '' },
          { name: 'Start children workflow', type: 'system', status: 'completed', created: '01 Dec 2026, 12:00:00', started: '01 Dec 2026, 12:00:00', ended: '01 Dec 2026, 12:00:20', workTime: '0s', duration: '20s', onReject: '' },
          { name: 'Legal & compliance review', type: 'human', status: 'rejected', created: '01 Dec 2026, 12:00:20', started: '01 Dec 2026, 14:00:00', ended: '02 Dec 2026, 09:30:00', workTime: '1h 15m', duration: '21h', onReject: 'Author draft & self-check' },
          { name: 'Author draft & self-check', type: 'human', status: 'completed', created: '02 Dec 2026, 09:30:00', started: '02 Dec 2026, 09:30:00', ended: '03 Dec 2026, 11:00:00', workTime: '1h 40m', duration: '1d 1h', onReject: '' },
          { name: 'Legal & compliance review', type: 'human', status: 'completed', created: '03 Dec 2026, 11:00:00', started: '03 Dec 2026, 11:00:00', ended: '05 Dec 2026, 16:00:00', workTime: '1h 20m', duration: '2d 5h', onReject: 'Author draft & self-check' },
          { name: 'Lock content for sign-off', type: 'system', status: 'completed', created: '05 Dec 2026, 16:00:00', started: '05 Dec 2026, 16:00:00', ended: '05 Dec 2026, 16:00:05', workTime: '0s', duration: '5s', onReject: '' },
          { name: 'Executive final approval', type: 'human', status: 'completed', created: '05 Dec 2026, 16:00:05', started: '06 Dec 2026, 09:00:00', ended: '06 Dec 2026, 15:08:00', workTime: '25m', duration: '23h', onReject: 'Legal & compliance review' },
          { name: 'Publish to portal', type: 'system', status: 'completed', created: '06 Dec 2026, 15:08:00', started: '06 Dec 2026, 15:08:00', ended: '06 Dec 2026, 15:09:12', workTime: '0s', duration: '1m 12s', onReject: '' },
        ],
      },
      {
        id: 'wf-9123', instanceKey: 'PDSFactSheetSignoff1475644817900', contentId: '1694555',
        docTitle: 'NZ KiwiSaver Growth Fund PDS', contentType: 'document', contentState: 'in_progress',
        templateId: 'tpl-356', templateTitle: 'PDS & Fact Sheet Sign-off', appliedMode: 'manual',
        currentStep: 'Executive final approval', stepNum: 5, totalSteps: 6, status: 'in_progress',
        due: '2026-12-12', owner: 'Sarah Chen', createdAt: '01 Dec 2026', createdBy: 'Priya Nair',
        startedAt: '01 Dec 2026, 11:22:00', endedAt: null, duration: '9d 1h', workTime: '4h 50m',
        tasks: [
          { name: 'Author draft & self-check', type: 'human', status: 'completed', created: '01 Dec 2026, 11:22:00', started: '01 Dec 2026, 11:22:00', ended: '03 Dec 2026, 10:00:00', workTime: '1h 50m', duration: '1d 22h', onReject: '' },
          { name: 'Start children workflow', type: 'system', status: 'completed', created: '03 Dec 2026, 10:00:00', started: '03 Dec 2026, 10:00:00', ended: '03 Dec 2026, 10:00:30', workTime: '0s', duration: '30s', onReject: '' },
          { name: 'Legal & compliance review', type: 'human', status: 'completed', created: '03 Dec 2026, 10:00:30', started: '03 Dec 2026, 10:00:30', ended: '08 Dec 2026, 16:30:00', workTime: '2h 15m', duration: '5d 6h', onReject: 'Author draft & self-check' },
          { name: 'Lock content for sign-off', type: 'system', status: 'completed', created: '08 Dec 2026, 16:30:00', started: '08 Dec 2026, 16:30:00', ended: '08 Dec 2026, 16:30:08', workTime: '0s', duration: '8s', onReject: '' },
          { name: 'Executive final approval', type: 'human', status: 'in_progress', created: '08 Dec 2026, 16:30:08', started: '09 Dec 2026, 09:00:00', ended: null, workTime: '45m', duration: '1d 20h', onReject: 'Legal & compliance review' },
          { name: 'Publish to portal', type: 'system', status: 'not_started', created: null, started: null, ended: null, workTime: '—', duration: '—', onReject: '' },
        ],
      },
    ],
  };

  const TODAY_ISO = '2026-12-10';
  const isOverdue = (due, status) => !!due && status !== 'completed' && due < TODAY_ISO;
  const isDueSoon = (due, status) => !!due && status !== 'completed' && due >= TODAY_ISO && due <= '2026-12-12';

  const dueBadge = (due, status) => {
    if (!due) return '<span class="text-label-sm text-light-on-surface-muted">No due date</span>';
    if (status === 'completed') return `<span class="text-label-sm text-light-on-surface-muted">Done · ${KS.fmtDate(due, true)}</span>`;
    if (isOverdue(due, status)) return `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-light-error-container text-light-on-error-container text-label-sm font-medium whitespace-nowrap shrink-0">${icon('schedule', 13)}Overdue · ${KS.fmtDate(due, true)}</span>`;
    if (isDueSoon(due, status)) return `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-light-warning-container text-light-on-warning-container text-label-sm font-medium whitespace-nowrap shrink-0">${icon('schedule', 13)}Due ${KS.fmtDate(due, true)}</span>`;
    return `<span class="inline-flex items-center gap-0.5 text-label-sm text-light-on-surface-muted whitespace-nowrap shrink-0">${icon('event', 13)}Due ${KS.fmtDate(due, true)}</span>`;
  };

  const getFilteredTasks = () => {
    const q = S.taskQuery.trim().toLowerCase();
    let list = S.tasks.filter((t) => {
      if (S.taskFilter !== 'all' && t.status !== S.taskFilter) return false;
      if (S.taskType !== 'all' && t.itemType !== S.taskType) return false;
      if (q && !`${t.title} ${t.itemTitle} ${t.templateTitle} ${t.itemId}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const rank = { pending: 0, in_progress: 1, paused: 2, rejected: 3, completed: 4 };
    list = [...list].sort((a, b) => {
      if (S.taskSort === 'title') return a.title.localeCompare(b.title);
      if (S.taskSort === 'due') return (a.due || '9999').localeCompare(b.due || '9999');
      // urgency: overdue first, then pending/in_progress, then due date
      const oa = isOverdue(a.due, a.status) ? 0 : 1;
      const ob = isOverdue(b.due, b.status) ? 0 : 1;
      if (oa !== ob) return oa - ob;
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return (a.due || '9999').localeCompare(b.due || '9999');
    });
    return list;
  };

  /* ---------- Render Header ---------- */
  function renderTopHeader() {
    const openCount = S.tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length;
    const tabBtn = (id, label, ic, extra = '') => {
      const on = S.tab === id;
      return `<button type="button" role="tab" aria-selected="${on}" data-wf-tab="${id}" class="h-9 inline-flex items-center gap-xs pb-sm pt-xs border-b-2 text-label-lg transition-colors ${on ? 'border-light-primary text-light-primary font-semibold' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'}">${icon(ic, 18)}${label}${extra}</button>`;
    };
    return `
      <div class="px-xl pt-md bg-light-surface border-b border-light-outline-subtle shrink-0">
        <div class="flex flex-wrap items-center justify-between gap-md">
          <div class="flex items-baseline gap-md min-w-0">
            <h1 class="font-headline text-title-lg text-light-on-surface whitespace-nowrap">My tasks &amp; workflows</h1>
            <p class="text-body-sm text-light-on-surface-variant truncate">Review assigned document and content tasks, or manage workflow templates.</p>
          </div>
        </div>
        <div role="tablist" aria-label="Workflow sections" class="flex items-end gap-xl mt-sm">
          ${tabBtn('tasks', 'My tasks', 'task_alt', `<span class="ml-1 px-1.5 py-0.5 rounded-full text-label-sm tabular-nums ${S.tab === 'tasks' ? 'bg-light-primary-container text-light-primary' : 'bg-light-surface-subtle text-light-on-surface-muted'}">${openCount}</span>`)}
          ${isAdmin() ? tabBtn('manager', 'Workflow manager', 'account_tree', `<span class="ml-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm text-[11px] font-medium bg-[#F0E4FD] text-[#5B1E96]">${icon('shield_person', 12)}Admin</span>`) : ''}
        </div>
      </div>`;
  }

  /* ---------- Tab 1: My Tasks ---------- */
  function renderMyTasks() {
    const counts = {
      all: S.tasks.length,
      pending: S.tasks.filter((t) => t.status === 'pending').length,
      in_progress: S.tasks.filter((t) => t.status === 'in_progress').length,
      paused: S.tasks.filter((t) => t.status === 'paused').length,
      completed: S.tasks.filter((t) => t.status === 'completed').length,
    };
    const overdueCount = S.tasks.filter((t) => isOverdue(t.due, t.status)).length;
    const filtered = getFilteredTasks();
    let sel = filtered.find((t) => t.id === S.selectedTaskId) || filtered[0] || null;
    if (sel) S.selectedTaskId = sel.id;

    const activeFilterCount = (S.taskFilter !== 'all' ? 1 : 0) + (S.taskType !== 'all' ? 1 : 0) + (S.taskSort !== 'urgency' ? 1 : 0) + (S.taskGroup !== 'none' ? 1 : 0);

    const renderTaskCard = (t) => {
      const on = sel && sel.id === t.id;
      const sm = STATUS_META[t.status] || STATUS_META.pending;
      return `
        <button type="button" data-pick-task="${t.id}" class="w-full text-left p-md rounded-md border transition-all flex flex-col gap-xs ${on ? 'border-light-primary bg-light-primary-container/35 ring-1 ring-light-primary/30' : 'border-light-outline-subtle bg-light-surface hover:border-light-outline'}">
          <div class="flex items-start justify-between gap-xs">
            <span class="text-body-md font-semibold text-light-on-surface leading-snug">${esc(t.title)}</span>
            ${chip(sm.label, sm.chip)}
          </div>
          <div class="flex items-center gap-xs text-body-sm text-light-on-surface-variant min-w-0">
            ${icon(t.itemType === 'document' ? 'description' : 'article', 15, 'text-light-on-surface-muted shrink-0')}
            <span class="truncate">${esc(t.itemTitle)}</span>
          </div>
          <div class="flex items-center justify-between gap-xs pt-xs border-t border-light-outline-subtle/70">
            ${dueBadge(t.due, t.status)}
            <span class="text-label-sm text-light-on-surface-muted truncate max-w-[140px]" title="${esc(t.templateTitle)}">${esc(t.templateTitle)}</span>
          </div>
        </button>`;
    };

    let listHtml = '';
    if (!filtered.length) {
      listHtml = `
        <div class="rounded-md border border-dashed border-light-outline-subtle p-xl text-center flex flex-col items-center gap-xs">
          ${icon('task_alt', 28, 'text-light-on-surface-muted')}
          <p class="text-body-md font-medium text-light-on-surface">No matching tasks</p>
          <p class="text-body-sm text-light-on-surface-muted">Try clearing your search or switching filters.</p>
          <button type="button" id="tClearFlt" class="mt-xs px-md py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle">Clear filters</button>
        </div>`;
    } else if (S.taskGroup === 'none') {
      listHtml = filtered.map(renderTaskCard).join('');
    } else {
      const groups = new Map();
      const keyOf = (t) => {
        if (S.taskGroup === 'workflow') return t.templateTitle;
        if (S.taskGroup === 'status') return STATUS_META[t.status]?.label || t.status;
        if (S.taskGroup === 'pkg') return t.pkg || 'No package';
        return t.itemType === 'document' ? t.itemTitle : (t.relatedDocs && t.relatedDocs[0] ? t.relatedDocs[0].title : t.itemTitle);
      };
      filtered.forEach((t) => { const k = keyOf(t); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); });
      listHtml = [...groups.entries()].map(([k, items]) => {
        const closed = !S.taskGrpOpen.has(k);
        return `
          <div class="flex flex-col gap-xs">
            <button type="button" data-tgrp="${esc(k)}" aria-expanded="${!closed}" class="w-full flex items-center justify-between gap-xs px-sm py-1.5 rounded-sm bg-light-surface-subtle hover:bg-light-outline-subtle/40 text-left">
              <span class="flex items-center gap-1 text-label-md font-semibold text-light-on-surface min-w-0">
                ${icon(closed ? 'chevron_right' : 'expand_more', 17, 'text-light-on-surface-variant shrink-0')}
                <span class="truncate">${esc(k)}</span>
              </span>
              <span class="px-1.5 py-0.5 rounded-full bg-light-surface border border-light-outline-subtle text-[11px] text-light-on-surface-variant tabular-nums shrink-0">${items.length}</span>
            </button>
            ${closed ? '' : `<div class="flex flex-col gap-sm pl-1">${items.map(renderTaskCard).join('')}</div>`}
          </div>`;
      }).join('');
    }

    return `
      <div class="flex-1 min-h-0 flex flex-col bg-light-surface-wave">
        <!-- Compact KPI strip -->
        <div class="px-xl py-sm bg-light-surface border-b border-light-outline-subtle flex flex-wrap items-center gap-lg shrink-0">
          <div class="flex items-center gap-xs text-body-sm"><span class="w-2 h-2 rounded-full bg-light-warning"></span><b class="tabular-nums">${counts.pending}</b><span class="text-light-on-surface-variant">Action required</span></div>
          <div class="flex items-center gap-xs text-body-sm"><span class="w-2 h-2 rounded-full bg-light-info"></span><b class="tabular-nums">${counts.in_progress}</b><span class="text-light-on-surface-variant">In progress</span></div>
          ${overdueCount ? `<div class="flex items-center gap-xs text-body-sm text-light-error">${icon('warning_amber', 16)}<b class="tabular-nums">${overdueCount}</b><span>Overdue</span></div>` : ''}
          <div class="flex items-center gap-xs text-body-sm"><span class="w-2 h-2 rounded-full bg-light-success"></span><b class="tabular-nums">${counts.completed}</b><span class="text-light-on-surface-variant">Completed</span></div>
        </div>

        <!-- Master-detail split -->
        <div class="flex-1 min-h-0 flex">
          <!-- Left queue (collapsible & resizable for reading long documents) -->
          ${S.queueOpen ? `
          <section id="tQueue" aria-label="Task queue" style="width:${S.queueW}px" class="shrink-0 bg-light-surface border-r border-light-outline-subtle flex flex-col min-h-0">
            <div class="p-md border-b border-light-outline-subtle flex flex-col gap-sm shrink-0">
              <div class="flex items-center gap-xs">
                <div class="relative flex-1 min-w-0">
                  ${icon('search', 17, 'absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none')}
                  <input id="taskSearch" type="search" value="${esc(S.taskQuery)}" placeholder="Search name or ID..." aria-label="Search my tasks" class="w-full h-8 pl-9 pr-sm py-1 rounded-sm border border-light-outline-subtle bg-light-surface text-body-sm focus:border-light-primary focus:ring-0">
                </div>
                <button type="button" id="tFltBtn" aria-expanded="${S.taskFltOpen}" class="inline-flex items-center gap-xs px-sm py-1.5 rounded-sm border border-light-outline-subtle bg-light-surface text-label-md text-light-on-surface hover:bg-light-surface-subtle shrink-0">
                  ${icon('tune', 16)}Filter${activeFilterCount ? `<span class="ml-0.5 px-1.5 rounded-full bg-light-primary text-light-on-primary text-[11px] tabular-nums">${activeFilterCount}</span>` : ''}
                </button>
              </div>
              <div id="tFltBox" class="${S.taskFltOpen ? 'flex' : 'hidden'} flex-col gap-xs pt-xs border-t border-light-outline-subtle">
                <select id="taskStatusSel" aria-label="Task status" class="w-full rounded-sm border border-light-outline-subtle bg-light-surface px-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0">
                  <option value="all" ${S.taskFilter === 'all' ? 'selected' : ''}>All statuses (${counts.all})</option>
                  <option value="pending" ${S.taskFilter === 'pending' ? 'selected' : ''}>Action required (${counts.pending})</option>
                  <option value="in_progress" ${S.taskFilter === 'in_progress' ? 'selected' : ''}>In progress (${counts.in_progress})</option>
                  <option value="paused" ${S.taskFilter === 'paused' ? 'selected' : ''}>Paused (${counts.paused})</option>
                  <option value="completed" ${S.taskFilter === 'completed' ? 'selected' : ''}>Completed (${counts.completed})</option>
                </select>
                <select id="taskTypeSel" aria-label="Filter by content type" class="w-full rounded-sm border border-light-outline-subtle bg-light-surface px-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0">
                  <option value="all" ${S.taskType === 'all' ? 'selected' : ''}>All content types</option>
                  <option value="document" ${S.taskType === 'document' ? 'selected' : ''}>Documents</option>
                  <option value="content" ${S.taskType === 'content' ? 'selected' : ''}>Content items</option>
                </select>
                <div class="flex items-center gap-xs pt-xs border-t border-light-outline-subtle/70">
                  <label for="taskSortSel" class="inline-flex items-center gap-1 text-label-sm text-light-on-surface-muted shrink-0">${icon('swap_vert', 15)}Sort by</label>
                  <select id="taskSortSel" aria-label="Sort by" class="flex-1 min-w-0 rounded-sm border border-light-outline-subtle bg-light-surface px-sm py-1 text-body-sm focus:border-light-primary focus:ring-0">
                    <option value="urgency" ${S.taskSort === 'urgency' ? 'selected' : ''}>Urgency</option>
                    <option value="due" ${S.taskSort === 'due' ? 'selected' : ''}>Due date</option>
                    <option value="title" ${S.taskSort === 'title' ? 'selected' : ''}>Title A–Z</option>
                  </select>
                </div>
                <select id="taskGroupSel" aria-label="Group list" class="w-full rounded-sm border border-light-outline-subtle bg-light-surface px-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0">
                  <option value="none" ${S.taskGroup === 'none' ? 'selected' : ''}>No grouping</option>
                  <option value="workflow" ${S.taskGroup === 'workflow' ? 'selected' : ''}>Group by workflow</option>
                  <option value="status" ${S.taskGroup === 'status' ? 'selected' : ''}>Group by status</option>
                  <option value="pkg" ${S.taskGroup === 'pkg' ? 'selected' : ''}>Group by package</option>
                  <option value="doc" ${S.taskGroup === 'doc' ? 'selected' : ''}>Group by document</option>
                </select>
              </div>
            </div>
            <div class="flex-1 min-h-0 overflow-y-auto p-md flex flex-col gap-sm">${listHtml}</div>
          </section>` : ''}

          <!-- Left splitter with drag-resize + circular chevron toggle (matching My Verifications) -->
          <div id="tSplitL" role="separator" tabindex="0" aria-orientation="vertical" aria-controls="tQueue" aria-label="Resize task queue. Drag, use Left and Right arrow keys, or double-click to reset." title="Drag to resize · Double-click to reset" class="relative z-10 w-1.5 shrink-0 cursor-col-resize bg-transparent hover:bg-light-primary/40 focus-visible:bg-light-primary/60 outline-none">
            <button type="button" data-toggle-pane="queue" title="${S.queueOpen ? 'Collapse queue panel' : 'Expand queue panel'}" aria-label="${S.queueOpen ? 'Collapse queue panel' : 'Expand queue panel'}" aria-expanded="${S.queueOpen}" class="absolute top-3.5 ${S.queueOpen ? '-left-[11px]' : 'left-1'} z-20 w-[21px] h-[21px] rounded-full border border-[#CFD1D2] bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle hover:text-light-on-surface shadow-sm flex items-center justify-center p-0">
              ${icon(S.queueOpen ? 'chevron_left' : 'chevron_right', 16)}
            </button>
          </div>

          <!-- Right task workspace (pinned header + independently scrollable reading pane) -->
          <section aria-label="Task details" class="flex-1 min-w-0 min-h-0 flex flex-col">
            ${sel ? renderTaskWorkspace(sel, filtered) : `<div class="h-full flex items-center justify-center text-body-md text-light-on-surface-muted">Select a task from the queue to inspect and act on it.</div>`}
          </section>
        </div>
      </div>`;
  }

  function renderTaskWorkspace(t, filtered = []) {
    const sm = STATUS_META[t.status] || STATUS_META.pending;
    const tIdx = filtered.findIndex((x) => x.id === t.id);
    const hasPrev = tIdx > 0;
    const hasNext = tIdx >= 0 && tIdx < filtered.length - 1;
    const tpl = S.templates.find((x) => x.id === t.templateId);
    const steps = tpl ? tpl.nodes.filter((n) => n.type !== 'start') : [];
    const wide = KS.rightRailOpen();
    const RTABS = [
      ['details', 'info', 'Details'],
      ['progress', 'account_tree', 'Progress'],
      ['activity', 'history', 'Activity'],
    ];
    const rTabLabel = (RTABS.find((x) => x[0] === S.rightTab) || RTABS[0])[2];

    const flowConnector = (passed, label = 'Success') => `
      <div class="flex flex-col items-center py-0.5" aria-hidden="true">
        <div class="w-0.5 h-3 ${passed ? 'bg-[#15803D]' : 'bg-light-outline-subtle'}"></div>
        <span class="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full ${passed ? 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]' : 'bg-light-surface-subtle text-light-on-surface-muted border border-light-outline-subtle'}">${label}</span>
        <div class="w-0.5 h-3 ${passed ? 'bg-[#15803D]' : 'bg-light-outline-subtle'}"></div>
      </div>`;

    const progressHtml = steps.length ? `
      <div class="flex flex-col gap-sm">
        <div class="flex items-center justify-between text-label-sm">
          <span class="text-light-on-surface-muted">Workflow progress</span>
          <span class="font-semibold text-light-on-surface tabular-nums">${Math.min(t.stepIndex, steps.length)} / ${steps.length}</span>
        </div>
        <div class="flex items-center gap-3 text-[10px] text-light-on-surface-muted">
          <span class="inline-flex items-center gap-1"><span class="w-3 border-t-2 border-[#15803D]"></span>Success</span>
          <span class="inline-flex items-center gap-1"><span class="w-3 border-t-2 border-dashed border-[#DC2626]"></span>Reject</span>
        </div>
        <div class="flex flex-col items-stretch">
          <div class="mx-auto px-md py-1 rounded-full bg-[#0B66C3] text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm">
            ${icon('play_circle', 14)}Start
          </div>
          ${flowConnector(t.stepIndex > 1 || t.status === 'completed' || t.stepIndex === 1)}
          ${steps.map((st, idx) => {
            const stepNo = idx + 1;
            const done = t.status === 'completed' || stepNo < t.stepIndex;
            const active = t.status !== 'completed' && stepNo === t.stepIndex;
            const isSys = st.type === 'system';
            const rejTarget = st.onReject ? steps.find((x) => x.id === st.onReject) : null;
            const edgePassed = done;
            return `
              <div class="relative">
                <div class="rounded-md border px-sm py-sm ${
                  done ? 'bg-[#F0FDF4] border-[#15803D]/40' :
                  active ? 'bg-light-primary-container/70 border-light-primary ring-2 ring-light-primary/25' :
                  'bg-light-surface border-light-outline-subtle opacity-80'
                }">
                  <div class="flex items-start gap-sm">
                    <span class="mt-0.5 shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      done ? 'bg-[#15803D] text-white' :
                      active ? 'bg-light-primary text-white' :
                      'bg-light-surface-subtle text-light-on-surface-muted border border-light-outline-subtle'
                    }">${done ? icon('check', 14, 'text-white') : stepNo}</span>
                    <div class="min-w-0 flex-1">
                      <div class="text-label-md leading-snug ${active ? 'font-semibold text-light-primary' : done ? 'font-medium text-[#166534]' : 'text-light-on-surface'}">${esc(st.name)}</div>
                      <div class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-light-on-surface-muted">
                        <span class="inline-flex items-center gap-0.5">${isSys ? icon('settings', 12) : icon('person', 12)}${isSys ? 'System' : 'Human'}</span>
                        ${done ? '<span class="text-[#15803D] font-medium">Completed</span>' : active ? '<span class="text-light-primary font-semibold">You are here</span>' : '<span>Upcoming</span>'}
                      </div>
                    </div>
                  </div>
                  ${rejTarget ? `
                    <div class="mt-1.5 ml-8 pl-sm border-l-2 border-dashed border-[#FECACA]">
                      <div class="text-[10px] font-semibold uppercase tracking-wide text-[#DC2626] mb-0.5">Reject / Failure</div>
                      <div class="text-[11px] text-light-on-surface-variant flex items-center gap-1">
                        ${icon('undo', 12, 'text-[#DC2626]')}
                        <span>Routes to <b class="text-light-on-surface">${esc(rejTarget.name)}</b></span>
                      </div>
                    </div>` : ''}
                </div>
                ${idx < steps.length - 1 ? flowConnector(edgePassed) : ''}
              </div>`;
          }).join('')}
          ${flowConnector(t.status === 'completed')}
          <div class="mx-auto px-md py-1 rounded-full ${t.status === 'completed' ? 'bg-[#E6F4EA] text-[#137333] border border-[#15803D]/40' : 'bg-light-surface-subtle text-light-on-surface-muted border border-light-outline-subtle'} text-[11px] font-semibold inline-flex items-center gap-1">
            ${icon('flag', 14)}${t.status === 'completed' ? 'Workflow complete' : 'Workflow complete'}
          </div>
        </div>
      </div>` : `<p class="text-body-sm text-light-on-surface-muted">No workflow steps configured for this task.</p>`;

    const detailsBodyHtml = `
      <div class="rounded-sm bg-light-surface-subtle border border-light-outline-subtle p-sm">
        <h3 class="text-label-md font-semibold text-light-on-surface mb-1 flex items-center gap-xs">${icon('info', 16, 'text-light-primary')}Instructions</h3>
        <p class="text-body-sm text-light-on-surface-variant leading-relaxed">${esc(t.instructions)}</p>
      </div>
      <div>
        <h3 class="text-label-md font-semibold text-light-on-surface mb-xs flex items-center gap-xs">${icon('group', 16, 'text-light-on-surface-variant')}Assigned to this task</h3>
        <ul class="flex flex-col gap-xs">
          ${t.assignees.map((a) => {
            const am = STATUS_META[a.status] || STATUS_META.pending;
            return `<li class="flex items-center justify-between gap-xs p-xs rounded-sm border border-light-outline-subtle bg-light-surface-subtle/40">
              <span class="flex items-center gap-xs min-w-0">${avatar(a.name, 'w-6 h-6')}<span class="text-body-sm font-medium truncate">${esc(a.name)}</span></span>
              ${chip(am.label, am.chip)}
            </li>`;
          }).join('')}
        </ul>
      </div>
      <dl class="border-t border-light-outline-subtle pt-sm grid grid-cols-2 gap-y-xs text-body-sm">
        <dt class="text-light-on-surface-muted">Content type</dt><dd class="text-light-on-surface text-right capitalize">${esc(t.itemType)}</dd>
        <dt class="text-light-on-surface-muted">Version</dt><dd class="text-light-on-surface text-right">${esc(t.version)}</dd>
        <dt class="text-light-on-surface-muted">Created</dt><dd class="text-light-on-surface text-right">${esc(t.createdOn)}</dd>
        <dt class="text-light-on-surface-muted">Workflow</dt><dd class="text-light-on-surface text-right truncate" title="${esc(t.templateTitle)}">${esc(t.templateTitle)}</dd>
      </dl>`;

    const rightPanelBody = S.rightTab === 'progress' ? progressHtml : S.rightTab === 'activity' ? renderTaskActivity(t) : detailsBodyHtml;

    const railTabsHtml = RTABS.map(([id, ic, label]) => {
      const on = S.detailsOpen && S.rightTab === id;
      const count = id === 'activity' ? t.activity.length : id === 'progress' ? steps.length : 0;
      const bdg = count ? (wide
        ? `<span class="ml-auto min-w-[18px] h-4 px-1 rounded-full bg-light-primary text-light-on-primary text-label-sm flex items-center justify-center">${count}</span>`
        : `<span class="absolute top-1.5 right-2 min-w-[16px] h-4 px-0.5 rounded-full bg-light-primary text-light-on-primary text-label-sm flex items-center justify-center">${count}</span>`) : '';
      return `<button type="button" data-t-rtab="${id}" title="${label}" aria-label="${label}" aria-pressed="${on}" class="${KS.railItemCls(on, wide)}">${icon(ic, 20)}${wide ? `<span class="text-[15px] truncate">${label}</span>` : ''}${bdg}</button>`;
    }).join('') + KS.railToggleBtn(wide);

    return `
      <!-- Center workspace (pinned header + scrollable preview) alongside full-height right context rail -->
      <div class="flex-1 min-h-0 flex">
        <div class="flex-1 min-w-0 min-h-0 flex flex-col">
          <!-- Pinned Task Header & Actions (right edge aligns with left edge of right panel) -->
          <div class="shrink-0 bg-light-surface border-b border-light-outline-subtle">
            <div class="px-lg py-sm flex flex-wrap items-center justify-between gap-sm">
              <div class="min-w-[260px] flex-1">
                <div class="flex flex-wrap items-center gap-xs">
                  <h2 class="font-headline text-title-md text-light-on-surface truncate">${esc(t.title)}</h2>
                  ${chip(sm.label, sm.chip)}
                  ${dueBadge(t.due, t.status)}
                </div>
                <p class="text-label-sm text-light-on-surface-variant truncate flex items-center gap-xs mt-0.5">
                  ${icon(t.itemType === 'document' ? 'description' : 'article', 14, 'text-light-primary shrink-0')}
                  <span>#${esc(t.itemId)} · ${esc(t.version)}</span>
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-xs shrink-0">
                ${t.status === 'pending' || t.status === 'paused' ? `<button type="button" data-task-act="start" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('play_arrow', 17)}${t.status === 'paused' ? 'Resume' : 'Start'}</button>` : ''}
                ${t.status === 'in_progress' ? `<button type="button" data-task-act="complete" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('check', 17)}Complete</button>` : ''}
                ${t.status !== 'completed' ? `<button type="button" data-task-act="reject" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-error/40 text-light-error text-label-md hover:bg-light-error-container/50">${icon('undo', 16)}Reject</button>` : ''}
                ${t.status !== 'completed' ? `<button type="button" data-task-act="reassign" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface hover:bg-light-surface-subtle">${icon('person_add', 16)}Reassign</button>` : ''}
                <a href="editor.html" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-primary hover:bg-light-primary-container/40">${icon('open_in_new', 16)}Open in editor</a>
                <div class="inline-flex items-center gap-1 pl-xs ml-xs border-l border-light-outline-subtle" role="group" aria-label="Step through tasks">
                  <button type="button" data-task-nav="prev" ${hasPrev ? '' : 'disabled'} title="Previous task" aria-label="Previous task" class="p-1 rounded-sm border border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle disabled:opacity-35 disabled:cursor-not-allowed">${icon('chevron_left', 18)}</button>
                  <span class="text-label-sm text-light-on-surface-muted tabular-nums px-1">${tIdx >= 0 ? `${tIdx + 1}/${filtered.length}` : '0/0'}</span>
                  <button type="button" data-task-nav="next" ${hasNext ? '' : 'disabled'} title="Next task" aria-label="Next task" class="p-1 rounded-sm border border-light-outline-subtle text-light-on-surface-variant hover:bg-light-surface-subtle disabled:opacity-35 disabled:cursor-not-allowed">${icon('chevron_right', 18)}</button>
                </div>
              </div>
            </div>
          </div>

          <!-- My Verifications-style preview toolbar: This item / In document · Document · Preview as -->
          <div class="px-lg pt-sm pb-xs shrink-0">
            <div class="flex flex-wrap items-center gap-sm">
              <div role="group" aria-label="What to show" class="inline-flex rounded-sm border border-light-outline-subtle bg-light-surface p-0.5">
                <button type="button" data-tview="item" aria-pressed="${S.viewMode === 'item'}" class="inline-flex items-center gap-xs px-md py-xs rounded-sm text-label-md ${S.viewMode === 'item' ? 'bg-light-primary-container text-light-primary' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'}">${icon('article', 16)}This item</button>
                <button type="button" data-tview="doc" aria-pressed="${S.viewMode === 'doc'}" class="inline-flex items-center gap-xs px-md py-xs rounded-sm text-label-md ${S.viewMode === 'doc' ? 'bg-light-primary-container text-light-primary' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'}">${icon('description', 16)}In document</button>
              </div>
              ${S.viewMode === 'doc' ? `
                <label class="inline-flex items-center gap-xs text-label-md text-light-on-surface-variant">Document
                  <select id="tRelDocSel" aria-label="Document to preview in" class="rounded-sm border border-light-outline bg-light-surface px-md py-xs pr-8 text-body-md text-light-on-surface focus:border-light-primary focus:ring-0 max-w-[300px]">
                    ${(t.relatedDocs && t.relatedDocs.length ? t.relatedDocs : [{ title: t.itemTitle }]).map((d, i) => `<option value="${i}" ${S.relatedDocIdx === i ? 'selected' : ''}>${esc(d.title)} (Dynamic)</option>`).join('')}
                  </select>
                </label>
                <label class="inline-flex items-center gap-xs text-label-md text-light-on-surface-variant">Preview as
                  <select id="tPrevAsSel" aria-label="Preview as stakeholder" class="rounded-sm border border-light-outline bg-light-surface px-md py-xs pr-8 text-body-md text-light-on-surface focus:border-light-primary focus:ring-0">
                    ${STAKEHOLDERS.map((sh) => `<option value="${sh.id}" ${S.previewAs === sh.id ? 'selected' : ''}>${esc(sh.name)}</option>`).join('')}
                  </select>
                </label>` : ''}
            </div>
          </div>

          <div class="flex-1 min-w-0 min-h-0 overflow-y-auto px-lg pb-lg pt-xs">
            <div class="max-w-3xl mx-auto rounded-md border border-light-outline-subtle shadow-sm bg-light-surface overflow-hidden">
              <div class="px-lg py-sm border-b border-light-outline-subtle flex items-center justify-between gap-sm bg-light-surface-subtle/50 sticky top-0 z-10">
                <span class="text-label-md font-semibold text-light-on-surface">Document preview</span>
                <span class="text-label-sm text-light-on-surface-muted">${esc((STAKEHOLDERS.find((x) => x.id === S.previewAs) || STAKEHOLDERS[0]).name)} · ${esc(t.version)}</span>
              </div>
              <div class="p-xl">
                ${renderTaskPreviewContent(t)}
              </div>
            </div>
          </div>
        </div>

        <!-- Right splitter with drag-resize + circular chevron toggle (matching My Verifications) -->
        <div id="tSplitR" role="separator" tabindex="0" aria-orientation="vertical" aria-controls="tDetails" aria-label="Resize task details panel. Drag, use Left and Right arrow keys, or double-click to reset." title="Drag to resize · Double-click to reset" class="relative z-10 w-1.5 shrink-0 cursor-col-resize bg-transparent hover:bg-light-primary/40 focus-visible:bg-light-primary/60 outline-none">
          <button type="button" data-toggle-pane="details" title="${S.detailsOpen ? 'Collapse context panel' : 'Expand context panel'}" aria-label="${S.detailsOpen ? 'Collapse context panel' : 'Expand context panel'}" aria-expanded="${S.detailsOpen}" class="absolute top-3.5 ${S.detailsOpen ? '-right-[11px]' : 'right-1'} z-20 w-[21px] h-[21px] rounded-full border border-[#CFD1D2] bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle hover:text-light-on-surface shadow-sm flex items-center justify-center p-0">
            ${icon(S.detailsOpen ? 'chevron_right' : 'chevron_left', 16)}
          </button>
        </div>

        ${S.detailsOpen ? `
        <aside id="tDetails" aria-label="Task context panel" style="width:${S.detailsW}px" class="shrink-0 min-h-0 border-l border-light-outline-subtle bg-light-surface flex flex-col">
          <div class="px-md py-sm border-b border-light-outline-subtle shrink-0">
            <h2 class="text-label-lg text-light-on-surface-variant uppercase tracking-wider">${esc(rTabLabel)}</h2>
          </div>
          <div class="flex-1 min-h-0 overflow-y-auto p-md flex flex-col gap-md">
            ${rightPanelBody}
          </div>
        </aside>` : ''}
        <aside id="tRailTabs" aria-label="Panel tabs" class="${KS.railCls(wide)}">${railTabsHtml}</aside>
      </div>`;
  }

  function renderTaskPreviewContent(t) {
    const sh = STAKEHOLDERS.find((x) => x.id === S.previewAs) || STAKEHOLDERS[0];
    const shBanner = `
      <div class="mb-md px-md py-xs rounded-sm bg-light-info-container/60 border border-light-info/25 text-body-sm text-light-on-info-container flex flex-wrap items-center justify-between gap-xs">
        <span><b>${esc(sh.name)}</b> · ${esc(sh.clause)}</span>
        <span class="text-label-sm opacity-80">Min. investment: ${esc(sh.minInv)}</span>
      </div>`;
    if (S.viewMode === 'doc' && t.relatedDocs && t.relatedDocs.length) {
      const doc = t.relatedDocs[S.relatedDocIdx] || t.relatedDocs[0];
      return `${shBanner}
        <div class="flex flex-col gap-md">
          <div class="p-md rounded-md bg-light-surface-subtle/70 border border-light-outline-subtle text-body-sm text-light-on-surface-muted">
            <p class="text-label-sm uppercase tracking-wider mb-1">Preceding section in ${esc(doc.title)}</p>
            <p>${esc(doc.before)}</p>
          </div>
          <div class="p-lg rounded-md ring-2 ring-light-primary relative bg-light-surface">
            <span class="absolute -top-3 left-md px-sm py-0.5 rounded-sm bg-light-primary text-light-on-primary text-label-sm font-medium">Reviewing this content</span>
            <div class="pt-xs">${t.previewHtml}</div>
          </div>
          <div class="p-md rounded-md bg-light-surface-subtle/70 border border-light-outline-subtle text-body-sm text-light-on-surface-muted">
            <p class="text-label-sm uppercase tracking-wider mb-1">Following section in ${esc(doc.title)}</p>
            <p>${esc(doc.after)}</p>
          </div>
        </div>`;
    }
    return `${shBanner}${t.previewHtml}`;
  }

  function renderTaskActivity(t) {
    return `
      <div class="flex flex-col gap-md">
        <ol class="flex flex-col gap-sm border-l-2 border-light-outline-subtle pl-md ml-xs">
          ${t.activity.map((a) => `
            <li class="relative">
              <span class="w-2.5 h-2.5 rounded-full bg-light-primary absolute -left-[21px] top-1.5 ring-2 ring-light-surface"></span>
              <div class="flex items-center gap-xs text-label-sm">
                <span class="font-semibold text-light-on-surface">${esc(a.by)}</span>
                <span class="text-light-on-surface-muted">· ${esc(a.when)}</span>
              </div>
              <p class="text-body-sm text-light-on-surface-variant mt-0.5">${esc(a.text)}</p>
            </li>`).join('')}
        </ol>
        <form id="taskNoteForm" class="flex gap-xs pt-sm border-t border-light-outline-subtle">
          <input id="taskNoteInput" type="text" placeholder="Add a note…" class="flex-1 min-w-0 rounded-sm border border-light-outline-subtle px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
          <button type="submit" class="px-sm py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover shrink-0">Post</button>
        </form>
      </div>`;
  }

  /* ---------- Tab 2: Workflow Manager (Admin) ---------- */
  function renderWorkflowManager() {
    if (S.editingTplId) return renderWorkflowBuilder();
    if (S.mgrView === 'instances' && S.selectedInstanceId) {
      const inst = S.instances.find((x) => x.id === S.selectedInstanceId);
      if (inst) return renderInstanceDrilldown(inst);
      S.selectedInstanceId = null;
    }

    const subBtn = (k, label, ic, count) => {
      const on = S.mgrView === k;
      return `<button type="button" data-mgr-view="${k}" class="inline-flex items-center gap-xs px-md py-xs rounded-sm text-label-md transition-colors ${on ? 'bg-light-primary text-light-on-primary font-semibold' : 'text-light-on-surface-variant hover:bg-light-surface-subtle'}">${icon(ic, 17)}${label}<span class="text-label-sm opacity-80 tabular-nums">(${count})</span></button>`;
    };

    return `
      <div class="flex-1 min-h-0 overflow-y-auto bg-light-surface-wave p-xl">
        <div class="max-w-6xl mx-auto flex flex-col gap-md">
          <div class="flex flex-wrap items-center justify-between gap-md">
            <div class="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface border border-light-outline-subtle">
              ${subBtn('templates', 'Templates & builder', 'schema', S.templates.length)}
              ${subBtn('instances', 'Running workflows', 'playlist_play', S.instances.length)}
            </div>
            ${S.mgrView === 'templates' ? `
              <div class="flex items-center gap-xs">
                <button type="button" data-mgr-act="import-tpl" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle bg-light-surface text-label-md text-light-on-surface hover:bg-light-surface-subtle">${icon('upload', 16)}Import</button>
                <button type="button" data-mgr-act="new-tpl" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('add', 17)}New template</button>
              </div>` : ''}
          </div>
          ${S.mgrView === 'templates' ? renderTemplatesTable() : renderInstancesTable()}
        </div>
      </div>`;
  }

  function renderTemplatesTable() {
    const q = S.tplQuery.trim().toLowerCase();
    const rows = S.templates.filter((t) => {
      if (S.tplType !== 'all' && t.contentType !== S.tplType) return false;
      if (S.tplAuto === 'yes' && !t.autoApply) return false;
      if (S.tplAuto === 'no' && t.autoApply) return false;
      if (q && !`${t.title} ${t.description} ${t.code}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <div class="rounded-md border border-light-outline-subtle bg-light-surface overflow-hidden">
        <div class="px-lg py-md border-b border-light-outline-subtle flex flex-wrap items-center gap-sm">
          <div class="relative flex-1 min-w-[220px]">
            ${icon('search', 17, 'absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-muted')}
            <input id="tplSearch" type="search" value="${esc(S.tplQuery)}" placeholder="Search templates by name, description or ID…" aria-label="Search templates" class="w-full pl-8 pr-sm py-1.5 rounded-sm border border-light-outline-subtle text-body-sm focus:border-light-primary focus:ring-0">
          </div>
          <select id="tplTypeSel" aria-label="Filter by content type" class="rounded-sm border border-light-outline-subtle px-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0">
            <option value="all" ${S.tplType === 'all' ? 'selected' : ''}>All content types</option>
            <option value="document" ${S.tplType === 'document' ? 'selected' : ''}>Document</option>
            <option value="content" ${S.tplType === 'content' ? 'selected' : ''}>Content item</option>
          </select>
          <select id="tplAutoSel" aria-label="Filter by auto-apply" class="rounded-sm border border-light-outline-subtle px-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0">
            <option value="all" ${S.tplAuto === 'all' ? 'selected' : ''}>Auto-apply: All</option>
            <option value="yes" ${S.tplAuto === 'yes' ? 'selected' : ''}>Auto-apply: On</option>
            <option value="no" ${S.tplAuto === 'no' ? 'selected' : ''}>Auto-apply: Manual</option>
          </select>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-light-outline-subtle bg-light-surface-subtle/60 text-label-sm text-light-on-surface-muted">
                <th class="px-lg py-sm font-medium">Template</th>
                <th class="px-md py-sm font-medium">Content type</th>
                <th class="px-md py-sm font-medium">Steps</th>
                <th class="px-md py-sm font-medium">Auto-apply</th>
                <th class="px-md py-sm font-medium">Active runs</th>
                <th class="px-md py-sm font-medium">Updated</th>
                <th class="px-lg py-sm font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-light-outline-subtle text-body-sm">
              ${rows.map((t) => {
                const steps = t.nodes.filter((n) => n.type !== 'start');
                const humanN = steps.filter((n) => n.type === 'human').length;
                const sysN = steps.filter((n) => n.type === 'system').length;
                return `
                  <tr class="hover:bg-light-surface-subtle/40 transition-colors">
                    <td class="px-lg py-md max-w-md">
                      <button type="button" data-open-builder="${t.id}" class="text-left group">
                        <div class="font-semibold text-light-on-surface group-hover:text-light-primary flex items-center gap-xs">
                          <span>${esc(t.title)}</span>
                          <span class="text-label-sm font-mono text-light-on-surface-muted">#${esc(t.code)}</span>
                        </div>
                        <p class="text-label-sm text-light-on-surface-muted line-clamp-2 mt-0.5">${esc(t.description)}</p>
                      </button>
                    </td>
                    <td class="px-md py-md">${chip(t.contentType === 'document' ? 'Document' : 'Content', 'neutral')}</td>
                    <td class="px-md py-md whitespace-nowrap">
                      <span class="text-body-sm font-medium tabular-nums">${steps.length}</span>
                      <span class="text-label-sm text-light-on-surface-muted ml-1">(${humanN} human, ${sysN} sys)</span>
                    </td>
                    <td class="px-md py-md">${t.autoApply ? chip('Auto-apply', 'info') : chip('Manual', 'outline')}</td>
                    <td class="px-md py-md tabular-nums font-medium">${t.activeInstances}</td>
                    <td class="px-md py-md whitespace-nowrap text-label-sm text-light-on-surface-muted">${esc(t.updatedAt)}<br>${esc(t.updatedBy)}</td>
                    <td class="px-lg py-md text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-xs">
                        <button type="button" data-open-builder="${t.id}" class="inline-flex items-center gap-1 px-sm py-1 rounded-sm border border-light-primary text-light-primary text-label-sm hover:bg-light-primary-container/50">${icon('edit', 14)}Edit in builder</button>
                        <button type="button" data-dup-tpl="${t.id}" title="Duplicate template" aria-label="Duplicate ${esc(t.title)}" class="p-1.5 rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('content_copy', 16)}</button>
                        <button type="button" data-exp-tpl="${t.id}" title="Export JSON" aria-label="Export ${esc(t.title)}" class="p-1.5 rounded-sm text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('download', 16)}</button>
                      </div>
                    </td>
                  </tr>`;
              }).join('') || `<tr><td colspan="7" class="px-lg py-xl text-center text-light-on-surface-muted">No templates match your filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderInstancesTable() {
    const q = S.instQuery.trim().toLowerCase();
    const rows = S.instances.filter((w) => {
      if (S.instTpl !== 'all' && w.templateId !== S.instTpl) return false;
      if (S.instStatus === 'overdue') {
        if (!isOverdue(w.due, w.status)) return false;
      } else if (S.instStatus !== 'all' && w.status !== S.instStatus) {
        return false;
      }
      if (q && !`${w.docTitle} ${w.templateTitle} ${w.id} ${w.owner}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <div class="rounded-md border border-light-outline-subtle bg-light-surface overflow-hidden">
        <div class="px-lg py-md border-b border-light-outline-subtle flex flex-wrap items-center gap-sm">
          <div class="relative flex-1 min-w-[220px]">
            ${icon('search', 17, 'absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-muted')}
            <input id="instSearch" type="search" value="${esc(S.instQuery)}" placeholder="Search by document, template, owner or ID…" aria-label="Search running workflows" class="w-full pl-8 pr-sm py-1.5 rounded-sm border border-light-outline-subtle text-body-sm focus:border-light-primary focus:ring-0">
          </div>
          <select id="instTplSel" aria-label="Filter by template" class="rounded-sm border border-light-outline-subtle px-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0">
            <option value="all" ${S.instTpl === 'all' ? 'selected' : ''}>All templates</option>
            ${S.templates.map((t) => `<option value="${t.id}" ${S.instTpl === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}
          </select>
          <select id="instStatusSel" aria-label="Filter by status" class="rounded-sm border border-light-outline-subtle px-sm py-1.5 text-body-sm focus:border-light-primary focus:ring-0">
            <option value="all" ${S.instStatus === 'all' ? 'selected' : ''}>All statuses</option>
            <option value="in_progress" ${S.instStatus === 'in_progress' ? 'selected' : ''}>In progress</option>
            <option value="overdue" ${S.instStatus === 'overdue' ? 'selected' : ''}>Overdue</option>
            <option value="paused" ${S.instStatus === 'paused' ? 'selected' : ''}>Paused</option>
            <option value="completed" ${S.instStatus === 'completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-light-outline-subtle bg-light-surface-subtle/60 text-label-sm text-light-on-surface-muted">
                <th class="px-lg py-sm font-medium">Document / Content</th>
                <th class="px-md py-sm font-medium">Template</th>
                <th class="px-md py-sm font-medium">Current step &amp; progress</th>
                <th class="px-md py-sm font-medium">Status</th>
                <th class="px-md py-sm font-medium">Current owner</th>
                <th class="px-lg py-sm font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-light-outline-subtle text-body-sm">
              ${rows.map((w) => {
                const sm = STATUS_META[w.status] || STATUS_META.in_progress;
                const pct = Math.round((w.stepNum / Math.max(1, w.totalSteps)) * 100);
                return `
                  <tr class="hover:bg-light-surface-subtle/40 transition-colors cursor-pointer" data-open-instance="${w.id}">
                    <td class="px-lg py-md">
                      <div class="font-semibold text-light-on-surface flex items-center gap-xs">
                        ${icon(w.contentType === 'document' ? 'description' : 'article', 16, 'text-light-on-surface-muted')}
                        <span>${esc(w.docTitle)}</span>
                      </div>
                      <div class="text-label-sm text-light-on-surface-muted mt-0.5 flex items-center gap-xs">
                        <span>${esc(w.id)}</span><span>·</span><span>Started ${esc(w.createdAt)} by ${esc(w.createdBy)}</span>
                      </div>
                    </td>
                    <td class="px-md py-md text-body-sm text-light-on-surface-variant">${esc(w.templateTitle)}</td>
                    <td class="px-md py-md min-w-[200px]">
                      <div class="flex items-center justify-between text-label-sm mb-1">
                        <span class="font-medium text-light-on-surface truncate max-w-[160px]">${esc(w.currentStep)}</span>
                        <span class="tabular-nums text-light-on-surface-muted">${w.stepNum}/${w.totalSteps}</span>
                      </div>
                      <div class="h-1.5 rounded-full bg-light-surface-subtle overflow-hidden">
                        <div class="h-full rounded-full ${w.status === 'completed' ? 'bg-light-success' : w.status === 'paused' ? 'bg-[#546E7A]' : 'bg-light-primary'}" style="width:${pct}%"></div>
                      </div>
                    </td>
                    <td class="px-md py-md whitespace-nowrap">
                      <div class="flex flex-col items-start gap-1">
                        ${chip(sm.label, sm.chip)}
                        ${dueBadge(w.due, w.status)}
                      </div>
                    </td>
                    <td class="px-md py-md whitespace-nowrap">
                      <span class="inline-flex items-center gap-xs">${avatar(w.owner, 'w-6 h-6')}<span>${esc(w.owner)}</span></span>
                    </td>
                    <td class="px-lg py-md text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-xs">
                        ${w.status !== 'completed' ? `<button type="button" data-inst-toggle="${w.id}" class="inline-flex items-center gap-1 px-sm py-1 rounded-sm border border-light-outline-subtle text-label-sm text-light-on-surface hover:bg-light-surface-subtle">${icon(w.status === 'paused' ? 'play_arrow' : 'pause', 15)}${w.status === 'paused' ? 'Resume' : 'Pause'}</button>` : ''}
                        <button type="button" data-open-instance="${w.id}" class="inline-flex items-center gap-1 px-sm py-1 rounded-sm border border-light-primary text-light-primary text-label-sm hover:bg-light-primary-container/40">${icon('visibility', 15)}Open</button>
                      </div>
                    </td>
                  </tr>`;
              }).join('') || `<tr><td colspan="6" class="px-lg py-xl text-center text-light-on-surface-muted">No workflow instances match your filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderInstanceDrilldown(w) {
    const sm = STATUS_META[w.status] || STATUS_META.in_progress;
    const tasks = w.tasks || [];
    const counts = {
      not_started: tasks.filter((t) => t.status === 'not_started').length,
      in_progress: tasks.filter((t) => t.status === 'in_progress' || t.status === 'paused').length,
      completed: tasks.filter((t) => t.status === 'completed').length,
      rejected: tasks.filter((t) => t.status === 'rejected').length,
    };
    const completedUnique = Math.min(w.stepNum, w.totalSteps);
    const pct = w.status === 'completed' ? 100 : Math.round((counts.completed / Math.max(1, tasks.length)) * 1000) / 10;
    const tpl = S.templates.find((x) => x.id === w.templateId);
    const tplAssignees = (taskName) => {
      const node = tpl?.nodes?.find((n) => n.name === taskName && n.type !== 'start');
      return (node && node.assignees) ? [...node.assignees] : [];
    };
    const taskAssignees = (t) => (t.assignees && t.assignees.length ? t.assignees : tplAssignees(t.name));
    const assigneeChips = (names, compact = false) => {
      if (!names || !names.length) return `<span class="text-label-sm text-light-on-surface-muted">Unassigned</span>`;
      return `<span class="inline-flex flex-wrap items-center gap-1">${names.map((n) => {
        const isGroup = ASSIGNEE_DIRECTORY.some((d) => d.kind === 'group' && d.name === n);
        return compact
          ? `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-light-surface border border-light-outline-subtle text-[11px] text-light-on-surface">${icon(isGroup ? 'group' : 'person', 12, 'text-light-on-surface-muted')}${esc(n)}</span>`
          : `<span class="inline-flex items-center gap-1 px-xs py-0.5 rounded-sm bg-light-primary-container/50 border border-light-primary/25 text-label-sm text-light-on-surface">${avatar(n, 'w-5 h-5')}<span>${esc(n)}</span>${isGroup ? '<span class="text-[10px] text-light-on-surface-muted">group</span>' : ''}</span>`;
      }).join('')}</span>`;
    };
    const flowSteps = (tpl ? tpl.nodes.filter((n) => n.type !== 'start') : []).map((n) => {
      const latest = [...tasks].reverse().find((t) => t.name === n.name);
      return { ...n, exec: latest ? latest.status : 'not_started', assignees: (latest && latest.assignees) || n.assignees || [] };
    });
    const currentTask = tasks.find((t) => t.status === 'in_progress' || t.status === 'paused') || null;
    const currentAssignees = currentTask ? taskAssignees(currentTask) : (w.owner ? [w.owner] : []);

    const pill = (label, tone = 'muted') => {
      const tones = {
        success: 'bg-light-success-container text-light-on-success-container border-light-success/30',
        info: 'bg-light-primary-container text-light-primary border-light-primary/30',
        error: 'bg-light-error-container text-light-on-error-container border-light-error/30',
        muted: 'bg-light-surface-subtle text-light-on-surface-variant border-light-outline-subtle',
        warn: 'bg-light-warning-container text-light-on-warning-container border-light-warning/30',
      };
      return `<span class="inline-flex items-center gap-1 px-sm py-1 rounded-full border text-label-sm font-medium ${tones[tone] || tones.muted}">${label}</span>`;
    };

    const statCard = (label, count, ic, tone) => `
      <div class="rounded-md border border-light-outline-subtle bg-light-surface p-md flex flex-col items-center gap-1 min-w-[110px] flex-1">
        ${icon(ic, 22, tone)}
        <div class="text-title-md font-semibold tabular-nums text-light-on-surface">${count}</div>
        <div class="text-label-sm text-light-on-surface-muted">${label}</div>
      </div>`;

    const nodeTone = (exec) => {
      if (exec === 'completed') return 'bg-[#F0FDF4] border-[#15803D]/50 text-[#166534]';
      if (exec === 'rejected') return 'bg-[#FEF2F2] border-[#DC2626]/50 text-[#B91C1C]';
      if (exec === 'in_progress' || exec === 'paused') return 'bg-light-primary-container/70 border-light-primary text-light-primary ring-2 ring-light-primary/20';
      return 'bg-light-surface border-light-outline-subtle text-light-on-surface-muted';
    };

    return `
      <div class="flex-1 min-h-0 overflow-y-auto bg-light-surface-wave p-xl">
        <div class="max-w-5xl mx-auto flex flex-col gap-lg pb-xl">
          <div class="flex flex-wrap items-start justify-between gap-md">
            <div class="min-w-0">
              <button type="button" data-inst-back class="inline-flex items-center gap-1 text-label-md text-light-on-surface-variant hover:text-light-primary mb-sm">${icon('arrow_back', 16)}Running workflows</button>
              <h2 class="font-headline text-title-lg text-light-on-surface truncate">${esc(w.docTitle)}</h2>
              <p class="text-body-md text-light-on-surface-variant mt-0.5">${esc(w.templateTitle)}</p>
            </div>
            <div class="flex flex-wrap items-center gap-xs shrink-0">
              ${w.status !== 'completed' ? `<button type="button" data-inst-toggle="${w.id}" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle bg-light-surface text-label-md text-light-on-surface hover:bg-light-surface-subtle">${icon(w.status === 'paused' ? 'play_arrow' : 'pause', 16)}${w.status === 'paused' ? 'Resume workflow' : 'Pause workflow'}</button>` : ''}
              <button type="button" data-open-builder="${w.templateId}" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('edit', 16)}Edit Workflow Template</button>
            </div>
          </div>

          <section class="rounded-md border border-light-outline-subtle bg-light-surface p-lg flex flex-col gap-sm">
            <h3 class="text-title-sm font-semibold text-light-on-surface">Details</h3>
            <div class="font-mono text-label-sm text-light-on-surface-muted break-all">${esc(w.instanceKey || w.id)}</div>
            <div class="flex flex-wrap items-center gap-xs">
              ${pill(`Status: ${sm.label.toLowerCase()}`, w.status === 'completed' ? 'success' : w.status === 'paused' ? 'warn' : 'info')}
              ${pill(`Content Type: ${w.contentType}`, 'muted')}
              ${pill(w.appliedMode === 'manual' ? 'Manually Applied' : 'Auto Applied', 'muted')}
              ${pill(`${w.totalSteps} Tasks`, 'info')}
              ${pill(`Created by: ${esc(w.createdBy)}`, 'muted')}
              ${dueBadge(w.due, w.status)}
            </div>
            <div class="mt-xs pt-sm border-t border-light-outline-subtle flex flex-col gap-xs">
              <div class="flex flex-wrap items-center gap-sm">
                <span class="text-label-sm text-light-on-surface-muted shrink-0">Current owner</span>
                <span class="inline-flex items-center gap-xs text-body-sm font-medium text-light-on-surface">${avatar(w.owner, 'w-6 h-6')}${esc(w.owner)}</span>
              </div>
              <div class="flex flex-wrap items-start gap-sm">
                <span class="text-label-sm text-light-on-surface-muted shrink-0 pt-0.5">Current step assignees</span>
                <div class="min-w-0 flex-1">
                  ${currentTask ? `<div class="text-label-sm text-light-on-surface-variant mb-1">${esc(currentTask.name)}</div>` : ''}
                  ${assigneeChips(currentAssignees)}
                </div>
              </div>
            </div>
          </section>

          <section class="rounded-md border border-light-outline-subtle bg-light-surface p-lg flex flex-col gap-md">
            <h3 class="text-title-sm font-semibold text-light-on-surface">Workflow Progress</h3>
            <div>
              <div class="flex items-center justify-between text-label-sm mb-1">
                <span class="text-light-on-surface-muted">Overall Completion</span>
                <span class="font-semibold text-light-on-surface tabular-nums">${pct.toFixed(1)}%</span>
              </div>
              <div class="h-2 rounded-full bg-light-surface-subtle overflow-hidden">
                <div class="h-full rounded-full bg-light-primary transition-all" style="width:${pct}%"></div>
              </div>
            </div>
            <div class="flex flex-wrap gap-sm">
              ${statCard('Not Started', counts.not_started, 'radio_button_unchecked', 'text-light-on-surface-muted')}
              ${statCard('In Progress', counts.in_progress, 'play_circle', 'text-light-primary')}
              ${statCard('Completed', counts.completed, 'check_circle', 'text-light-success')}
              ${statCard('Rejected', counts.rejected, 'block', 'text-light-error')}
            </div>
            <div>
              <h4 class="text-label-md font-semibold text-light-on-surface mb-xs">Execution Timeline</h4>
              <div class="flex flex-wrap gap-xs">
                ${pill(`Started: ${esc(w.startedAt || w.createdAt)}`, 'muted')}
                ${pill(`Ended: ${esc(w.endedAt || '—')}`, 'muted')}
                ${pill(`Total Duration: ${esc(w.duration || '—')}`, 'muted')}
                ${pill(`Total Work Time: ${esc(w.workTime || '—')}`, 'muted')}
              </div>
              <p class="mt-sm text-label-sm text-light-on-surface-muted"><b class="text-light-on-surface">${completedUnique}</b> of <b class="text-light-on-surface">${w.totalSteps}</b> tasks completed</p>
            </div>
          </section>

          <section class="rounded-md border border-light-outline-subtle bg-light-surface p-lg flex flex-col gap-sm">
            <h3 class="text-title-sm font-semibold text-light-on-surface">Content Tracking</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-sm">
              <div class="rounded-sm border border-light-outline-subtle bg-light-surface-subtle/50 p-sm">
                <div class="text-label-sm text-light-on-surface-muted mb-1">Content ID</div>
                <div class="text-body-md font-medium text-light-on-surface font-mono">${esc(w.contentId || '—')}</div>
              </div>
              <div class="rounded-sm border border-light-outline-subtle bg-light-surface-subtle/50 p-sm">
                <div class="text-label-sm text-light-on-surface-muted mb-1">Content Name</div>
                <div class="text-body-md font-medium text-light-on-surface truncate" title="${esc(w.docTitle)}">${esc(w.docTitle)}</div>
              </div>
              <div class="rounded-sm border border-light-outline-subtle bg-light-surface-subtle/50 p-sm">
                <div class="text-label-sm text-light-on-surface-muted mb-1">State</div>
                <div>${chip((STATUS_META[w.contentState] || sm).label, (STATUS_META[w.contentState] || sm).chip)}</div>
              </div>
            </div>
          </section>

          <section class="rounded-md border border-light-outline-subtle bg-light-surface p-lg flex flex-col gap-sm">
            <div class="flex items-center justify-between gap-sm">
              <h3 class="text-title-sm font-semibold text-light-on-surface">Workflow Visualization</h3>
              <div class="flex items-center gap-3 text-[10px] text-light-on-surface-muted">
                <span class="inline-flex items-center gap-1"><span class="w-3 border-t-2 border-[#15803D]"></span>Success</span>
                <span class="inline-flex items-center gap-1"><span class="w-3 border-t-2 border-dashed border-[#DC2626]"></span>Fail / Reject</span>
              </div>
            </div>
            <div class="rounded-md bg-[#F6F8FB] border border-light-outline-subtle p-lg overflow-x-auto">
              <div class="flex flex-col items-center min-w-[280px]">
                <div class="px-md py-1 rounded-full bg-[#0B66C3] text-white text-[11px] font-semibold inline-flex items-center gap-1">${icon('play_circle', 14)}Start</div>
                ${flowSteps.map((st, idx) => {
                  const exec = st.exec;
                  const done = exec === 'completed';
                  return `
                    <div class="flex flex-col items-center py-0.5" aria-hidden="true">
                      <div class="w-0.5 h-3 ${done || exec === 'in_progress' || exec === 'paused' || exec === 'rejected' ? 'bg-[#15803D]' : 'bg-light-outline-subtle'}"></div>
                      <span class="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full ${done ? 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]' : 'bg-light-surface text-light-on-surface-muted border border-light-outline-subtle'}">Success</span>
                      <div class="w-0.5 h-3 ${done || exec === 'in_progress' || exec === 'paused' || exec === 'rejected' ? 'bg-[#15803D]' : 'bg-light-outline-subtle'}"></div>
                    </div>
                    <div class="relative w-full max-w-sm">
                      <div class="rounded-md border px-md py-sm ${nodeTone(exec)}">
                        <div class="flex items-center justify-between gap-sm">
                          <div class="min-w-0">
                            <div class="text-label-md font-semibold truncate">${esc(st.name)}</div>
                            <div class="text-[11px] opacity-80 flex items-center gap-1 mt-0.5">${icon(st.type === 'system' ? 'settings' : 'person', 12)}${st.type === 'system' ? 'System' : 'Human'} · ${(TASK_EXEC_META[exec] || TASK_EXEC_META.not_started).label}</div>
                            ${st.type !== 'system' ? `<div class="mt-1.5">${assigneeChips(st.assignees || [], true)}</div>` : `<div class="mt-1 text-[11px] opacity-70">Automated action</div>`}
                          </div>
                          <span class="shrink-0 text-[11px] font-mono opacity-70">${idx + 1}</span>
                        </div>
                        ${st.onReject ? `<div class="mt-1.5 pl-sm border-l-2 border-dashed border-[#FECACA] text-[11px] text-[#DC2626] flex items-center gap-1">${icon('undo', 12)}Fail → ${esc((flowSteps.find((x) => x.id === st.onReject) || {}).name || st.onReject)}</div>` : ''}
                      </div>
                    </div>`;
                }).join('')}
                <div class="flex flex-col items-center py-0.5" aria-hidden="true">
                  <div class="w-0.5 h-3 ${w.status === 'completed' ? 'bg-[#15803D]' : 'bg-light-outline-subtle'}"></div>
                </div>
                <div class="px-md py-1 rounded-full ${w.status === 'completed' ? 'bg-[#E6F4EA] text-[#137333] border border-[#15803D]/40' : 'bg-light-surface text-light-on-surface-muted border border-light-outline-subtle'} text-[11px] font-semibold inline-flex items-center gap-1">${icon('flag', 14)}Workflow complete</div>
              </div>
            </div>
          </section>

          <section class="rounded-md border border-light-outline-subtle bg-light-surface overflow-hidden">
            <div class="px-lg py-md border-b border-light-outline-subtle">
              <h3 class="text-title-sm font-semibold text-light-on-surface">Task Execution History</h3>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse min-w-[860px]">
                <thead>
                  <tr class="bg-light-surface-subtle/60 text-label-sm text-light-on-surface-muted border-b border-light-outline-subtle">
                    <th class="px-lg py-sm font-medium">Task</th>
                    <th class="px-md py-sm font-medium">Assignees</th>
                    <th class="px-md py-sm font-medium">Status</th>
                    <th class="px-md py-sm font-medium">Created</th>
                    <th class="px-md py-sm font-medium">Started</th>
                    <th class="px-md py-sm font-medium">Ended</th>
                    <th class="px-md py-sm font-medium">Work Time</th>
                    <th class="px-lg py-sm font-medium">Duration</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-light-outline-subtle text-body-sm">
                  ${tasks.map((t, i) => {
                    const tm = TASK_EXEC_META[t.status] || TASK_EXEC_META.not_started;
                    const asg = taskAssignees(t);
                    return `<tr class="hover:bg-light-surface-subtle/30">
                      <td class="px-lg py-sm"><span class="font-medium text-light-on-surface">Task ${i + 1}:</span> ${esc(t.name)}</td>
                      <td class="px-md py-sm">${t.type === 'system' ? '<span class="text-label-sm text-light-on-surface-muted">System</span>' : assigneeChips(asg, true)}</td>
                      <td class="px-md py-sm">${chip(tm.label, tm.chip)}</td>
                      <td class="px-md py-sm text-light-on-surface-muted whitespace-nowrap">${esc(t.created || '—')}</td>
                      <td class="px-md py-sm text-light-on-surface-muted whitespace-nowrap">${esc(t.started || '—')}</td>
                      <td class="px-md py-sm text-light-on-surface-muted whitespace-nowrap">${esc(t.ended || '—')}</td>
                      <td class="px-md py-sm text-light-on-surface-muted whitespace-nowrap">${esc(t.workTime || '—')}</td>
                      <td class="px-lg py-sm text-light-on-surface-muted whitespace-nowrap">${esc(t.duration || '—')}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
            <div class="px-lg py-sm border-t border-light-outline-subtle flex flex-wrap gap-lg text-label-sm text-light-on-surface-muted bg-light-surface-subtle/40">
              <span>Total workflow duration: <b class="text-light-on-surface">${esc(w.duration || '—')}</b></span>
              <span>Total work time: <b class="text-light-on-surface">${esc(w.workTime || '—')}</b></span>
            </div>
          </section>
        </div>
      </div>`;
  }

  /* ---------- Visual Workflow Builder ---------- */
  function renderWorkflowBuilder() {
    const tpl = S.templates.find((x) => x.id === S.editingTplId);
    if (!tpl) { S.editingTplId = null; return renderWorkflowManager(); }
    const selNode = tpl.nodes.find((n) => n.id === S.selectedNodeId) || tpl.nodes[1] || tpl.nodes[0];
    S.selectedNodeId = selNode ? selNode.id : null;
    const steps = tpl.nodes.filter((n) => n.type !== 'start');

    const nodeCard = (n, idx) => {
      const on = selNode && selNode.id === n.id;
      if (n.type === 'start') {
        return `
          <button type="button" data-pick-node="${n.id}" class="px-lg py-sm rounded-full border-2 font-semibold text-label-md flex items-center gap-xs shadow-sm transition-all ${on ? 'border-light-primary bg-light-primary text-light-on-primary ring-4 ring-light-primary/20' : 'border-light-outline bg-light-surface text-light-on-surface hover:border-light-primary'}">
            ${icon('play_circle', 18)}<span>Start</span>
          </button>`;
      }
      const isSys = n.type === 'system';
      const rejTarget = n.onReject ? tpl.nodes.find((x) => x.id === n.onReject) : null;
      return `
        <div class="flex flex-col items-center">
          <button type="button" data-pick-node="${n.id}" class="w-72 text-left rounded-md border-2 bg-light-surface p-md shadow-sm transition-all ${on ? 'border-light-primary ring-4 ring-light-primary/15' : isSys ? 'border-[#0F766E]/40 hover:border-[#0F766E]' : 'border-light-outline-subtle hover:border-light-primary'}">
            <div class="flex items-center justify-between gap-xs mb-xs">
              <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[11px] font-semibold uppercase tracking-wide ${isSys ? 'bg-[#E6F4F1] text-[#0F766E]' : 'bg-light-primary-container text-light-primary'}">
                ${icon(isSys ? 'settings' : 'person', 13)}${isSys ? 'System task' : `Step ${idx} · Human task`}
              </span>
              ${!isSys && n.slaDays ? `<span class="text-label-sm text-light-on-surface-muted tabular-nums">${n.slaDays}d SLA</span>` : ''}
            </div>
            <p class="text-body-md font-semibold text-light-on-surface leading-snug">${esc(n.name)}</p>
            ${isSys
              ? `<p class="text-label-sm text-light-on-surface-muted mt-1">${esc((SYSTEM_ACTIONS.find((a) => a.id === n.action) || {}).desc || 'Automated workflow action')}</p>`
              : `<div class="mt-sm flex items-center justify-between gap-xs">
                   <div class="flex items-center gap-1 flex-wrap">${(n.assignees || []).map((a) => `<span class="px-1.5 py-0.5 rounded-sm bg-light-surface-subtle border border-light-outline-subtle text-[11px] text-light-on-surface-variant">${esc(a)}</span>`).join('') || '<span class="text-label-sm text-light-on-surface-muted">Unassigned</span>'}</div>
                 </div>`}
            ${rejTarget ? `<div class="mt-sm pt-xs border-t border-light-outline-subtle flex items-center gap-1 text-[11px] text-light-error">${icon('undo', 13)}<span>On reject → <b>${esc(rejTarget.name)}</b></span></div>` : ''}
          </button>
        </div>`;
    };

    const connector = () => `
      <div class="flex flex-col items-center py-1 text-light-on-surface-muted">
        <div class="w-0.5 h-5 bg-light-outline"></div>
        ${icon('arrow_drop_down', 20, '-mt-2 text-light-outline')}
      </div>`;

    return `
      <div class="flex-1 min-h-0 flex flex-col bg-light-surface">
        <!-- Builder Top Bar -->
        <div class="px-xl py-sm border-b border-light-outline-subtle bg-light-surface flex flex-wrap items-center justify-between gap-md shrink-0">
          <div class="flex items-center gap-sm min-w-0 flex-1">
            <button type="button" data-builder-act="back" class="inline-flex items-center gap-1 px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle shrink-0">${icon('arrow_back', 16)}Templates</button>
            <div class="min-w-0 flex-1">
              <input id="bldTitle" value="${esc(tpl.title)}" aria-label="Template title" class="w-full max-w-md bg-transparent border-0 p-0 text-title-md font-semibold text-light-on-surface focus:ring-0">
              <input id="bldDesc" value="${esc(tpl.description)}" aria-label="Template description" class="w-full max-w-xl bg-transparent border-0 p-0 text-label-sm text-light-on-surface-muted focus:ring-0">
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-xs shrink-0">
            <select id="bldContentType" aria-label="Target content type" class="rounded-sm border border-light-outline-subtle px-sm py-1 text-label-md focus:border-light-primary focus:ring-0">
              <option value="document" ${tpl.contentType === 'document' ? 'selected' : ''}>For: Document</option>
              <option value="content" ${tpl.contentType === 'content' ? 'selected' : ''}>For: Content item</option>
            </select>
            <label class="inline-flex items-center gap-xs px-sm py-1 rounded-sm border border-light-outline-subtle text-label-sm cursor-pointer">
              <input type="checkbox" id="bldAutoApply" ${tpl.autoApply ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">
              <span>Auto-apply</span>
            </label>
            <button type="button" data-builder-act="recalc" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('format_list_numbered', 16)}Recalculate sequences</button>
            <button type="button" data-exp-tpl="${tpl.id}" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('download', 16)}Export</button>
            <button type="button" data-builder-act="save" class="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('save', 16)}Save template</button>
          </div>
        </div>

        <!-- Builder Toolbar -->
        <div class="px-xl py-xs border-b border-light-outline-subtle bg-light-surface-subtle/50 flex flex-wrap items-center justify-between gap-sm shrink-0">
          <div class="flex items-center gap-xs">
            <span class="text-label-sm font-semibold text-light-on-surface-variant mr-xs">Add step:</span>
            <button type="button" data-builder-act="add-human" class="inline-flex items-center gap-xs px-sm py-1 rounded-sm bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-hover">${icon('person_add', 15)}Human task</button>
            <button type="button" data-builder-act="add-system" class="inline-flex items-center gap-xs px-sm py-1 rounded-sm bg-[#0F766E] text-white text-label-sm hover:opacity-90">${icon('settings', 15)}System task</button>
          </div>
          <div class="flex items-center gap-xs text-label-sm text-light-on-surface-muted">
            <button type="button" data-builder-act="auto-layout" class="inline-flex items-center gap-xs px-sm py-1 rounded-sm border border-light-outline-subtle bg-light-surface text-light-on-surface-variant hover:bg-light-surface-subtle">${icon('account_tree', 15)}Auto-layout</button>
          </div>
        </div>

        <!-- React Flow Canvas + Right Properties Inspector -->
        <div class="flex-1 min-h-0 flex">
          <div id="wfFlowHost" class="flex-1 min-w-0 h-full relative bg-[#F6F8FB]"></div>

          <!-- Right Properties Inspector -->
          <aside id="wfNodeInspector" aria-label="Node properties" class="w-96 shrink-0 border-l border-light-outline-subtle bg-light-surface overflow-y-auto p-lg">
            ${selNode ? renderNodeInspector(tpl, selNode, steps) : `<p class="text-body-sm text-light-on-surface-muted">Select a task on the canvas to edit its properties.</p>`}
          </aside>
        </div>
      </div>`;
  }

  function renderNodeInspector(tpl, node, steps) {
    if (node.type === 'start') {
      return `
        <div class="flex flex-col gap-md">
          <div class="flex items-center gap-xs text-title-sm font-semibold text-light-on-surface">${icon('play_circle', 20, 'text-light-primary')}<span>Start trigger</span></div>
          <p class="text-body-sm text-light-on-surface-variant">Entry point for <b>${esc(tpl.title)}</b>. Runs on <b>${tpl.contentType === 'document' ? 'Documents' : 'Content items'}</b>${tpl.autoApply ? ' automatically when created.' : ' when started manually or via Portfolio Management.'}</p>
          <div class="rounded-sm bg-light-surface-subtle border border-light-outline-subtle p-sm text-label-sm text-light-on-surface-muted">
            Total configured steps: <b class="text-light-on-surface">${steps.length}</b>
          </div>
        </div>`;
    }

    const idx = tpl.nodes.findIndex((n) => n.id === node.id);
    const isSys = node.type === 'system';

    return `
      <div class="flex flex-col gap-md">
        <div class="flex items-center justify-between gap-xs pb-sm border-b border-light-outline-subtle">
          <div class="flex items-center gap-xs">
            ${icon(isSys ? 'settings' : 'person', 19, isSys ? 'text-[#0F766E]' : 'text-light-primary')}
            <h3 class="text-title-sm font-semibold text-light-on-surface">${isSys ? 'System task' : 'Human task'}</h3>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" data-node-act="up" ${idx <= 1 ? 'disabled' : ''} title="Move step up" class="p-1 rounded-sm hover:bg-light-surface-subtle disabled:opacity-30">${icon('arrow_upward', 16)}</button>
            <button type="button" data-node-act="down" ${idx >= tpl.nodes.length - 1 ? 'disabled' : ''} title="Move step down" class="p-1 rounded-sm hover:bg-light-surface-subtle disabled:opacity-30">${icon('arrow_downward', 16)}</button>
            <button type="button" data-node-act="delete" title="Delete step" class="p-1 rounded-sm text-light-error hover:bg-light-error-container/50">${icon('delete_outline', 16)}</button>
          </div>
        </div>

        <label class="block">
          <span class="block text-label-md text-light-on-surface-variant mb-xs">Task name</span>
          <input id="niName" value="${esc(node.name)}" class="w-full rounded-sm border border-light-outline-subtle px-sm py-xs text-body-md focus:border-light-primary focus:ring-0">
        </label>

        ${isSys ? `
          <label class="block">
            <span class="block text-label-md text-light-on-surface-variant mb-xs">Automated action</span>
            <select id="niAction" class="w-full rounded-sm border border-light-outline-subtle px-sm py-xs text-body-md focus:border-light-primary focus:ring-0">
              ${SYSTEM_ACTIONS.map((a) => `<option value="${a.id}" ${node.action === a.id ? 'selected' : ''}>${esc(a.label)}</option>`).join('')}
            </select>
          </label>
          <div class="border-t border-light-outline-subtle pt-sm flex flex-col gap-sm">
            <h4 class="text-label-md font-semibold text-light-on-surface flex items-center gap-xs">${icon('tune', 15, 'text-[#0F766E]')}Parameters</h4>
            ${(SYSTEM_ACTION_PARAMS[node.action] || []).map((p) => {
              const cur = node.params && node.params[p.key] !== undefined ? node.params[p.key] : p.def;
              if (p.type === 'select') {
                return `<label class="block">
                  <span class="block text-label-sm text-light-on-surface-variant mb-xs">${esc(p.label)}</span>
                  <select data-sys-param="${esc(p.key)}" class="w-full rounded-sm border border-light-outline-subtle px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
                    ${p.options.map((opt) => `<option value="${esc(opt)}" ${cur === opt ? 'selected' : ''}>${esc(opt)}</option>`).join('')}
                  </select>
                </label>`;
              }
              if (p.type === 'checkbox') {
                return `<label class="flex items-center gap-xs text-body-sm text-light-on-surface cursor-pointer select-none">
                  <input type="checkbox" data-sys-param="${esc(p.key)}" ${cur ? 'checked' : ''} class="rounded-sm border-light-outline text-light-primary focus:ring-0">
                  <span>${esc(p.label)}</span>
                </label>`;
              }
              if (p.type === 'number') {
                return `<label class="block">
                  <span class="block text-label-sm text-light-on-surface-variant mb-xs">${esc(p.label)}</span>
                  <input type="number" data-sys-param="${esc(p.key)}" value="${esc(cur)}" min="1" class="w-28 rounded-sm border border-light-outline-subtle px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
                </label>`;
              }
              return `<label class="block">
                <span class="block text-label-sm text-light-on-surface-variant mb-xs">${esc(p.label)}</span>
                <input type="text" data-sys-param="${esc(p.key)}" value="${esc(cur)}" class="w-full rounded-sm border border-light-outline-subtle px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
              </label>`;
            }).join('')}
          </div>
        ` : `
          <label class="block">
            <span class="block text-label-md text-light-on-surface-variant mb-xs">Task instructions</span>
            <textarea id="niInstr" rows="3" class="w-full rounded-sm border border-light-outline-subtle px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">${esc(node.instructions || '')}</textarea>
          </label>

          <div>
            <span class="block text-label-md text-light-on-surface-variant mb-xs">Assignees &amp; teams</span>
            <div class="flex flex-col gap-xs">
              ${(node.assignees && node.assignees.length) ? `
                <div class="flex flex-wrap gap-1.5">
                  ${node.assignees.map((r) => {
                    const grp = ASSIGNEE_DIRECTORY.find((d) => d.kind === 'group' && d.name === r);
                    if (grp) {
                      const qVal = (node.groupQuorums && node.groupQuorums[r]) || '1';
                      const opts = Array.from({ length: grp.members }, (_, i) => {
                        const n = i + 1;
                        const lbl = n === 1 ? `1/${grp.members}` : n === grp.members ? `${n}/${grp.members} (All)` : `${n}/${grp.members}`;
                        return `<option value="${n}" ${String(qVal) === String(n) ? 'selected' : ''}>${lbl}</option>`;
                      }).join('');
                      return `<span class="inline-flex items-center gap-1 pl-xs pr-1 py-0.5 rounded-sm bg-[#F0FDFA] border border-[#0F766E]/40 text-[#0F766E] text-label-sm font-medium">
                        ${icon('group', 13, 'shrink-0')}
                        <span>${esc(r)}</span>
                        <select data-quorum-val="${esc(r)}" title="Required quorum for ${esc(r)}" aria-label="Quorum for ${esc(r)}" class="ml-0.5 rounded bg-white/90 border border-[#0F766E]/30 px-1 py-0 text-[11px] font-semibold text-[#0F766E] focus:border-[#0F766E] focus:ring-0 cursor-pointer">${opts}</select>
                        <button type="button" data-toggle-assignee="${esc(r)}" aria-label="Remove ${esc(r)}" class="ml-0.5 hover:text-light-error leading-none">×</button>
                      </span>`;
                    }
                    return `<span class="inline-flex items-center gap-1 px-xs py-0.5 rounded-sm bg-light-primary-container border border-light-primary/40 text-light-primary text-label-sm font-medium">
                      ${icon('person', 13, 'shrink-0')}
                      <span>${esc(r)}</span>
                      <button type="button" data-toggle-assignee="${esc(r)}" aria-label="Remove ${esc(r)}" class="hover:text-light-error leading-none">×</button>
                    </span>`;
                  }).join('')}
                </div>` : `<p class="text-label-sm text-light-on-surface-muted">No users or groups assigned yet.</p>`}
              <div class="relative">
                <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none">${icon('search', 16)}</span>
                <input id="niAssigneeQ" type="search" value="${esc(S.assigneeQ || '')}" placeholder="Search users or groups…" aria-label="Search users or groups" class="w-full rounded-sm border border-light-outline-subtle pl-8 pr-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
              </div>
              <div id="niAssigneeList" class="max-h-36 overflow-y-auto rounded-sm border border-light-outline-subtle divide-y divide-light-outline-subtle bg-light-surface">
                ${(() => {
                  const q = (S.assigneeQ || '').trim().toLowerCase();
                  const matches = ASSIGNEE_DIRECTORY.filter((d) => !q || d.name.toLowerCase().includes(q) || d.role.toLowerCase().includes(q) || d.kind.includes(q));
                  if (!matches.length) return `<div class="px-sm py-xs text-label-sm text-light-on-surface-muted">No matching users or groups</div>`;
                  return matches.map((d) => {
                    const on = (node.assignees || []).includes(d.name);
                    return `<button type="button" data-toggle-assignee="${esc(d.name)}" class="w-full px-sm py-1.5 flex items-center justify-between gap-xs text-left hover:bg-light-surface-subtle ${on ? 'bg-light-primary-container/40' : ''}">
                      <span class="flex items-center gap-xs min-w-0">
                        ${icon(d.kind === 'group' ? 'group' : 'person', 15, d.kind === 'group' ? 'text-[#0F766E] shrink-0' : 'text-light-primary shrink-0')}
                        <span class="min-w-0">
                          <span class="block text-body-sm font-medium text-light-on-surface truncate">${esc(d.name)}</span>
                          <span class="block text-[11px] text-light-on-surface-muted truncate">${esc(d.role)}</span>
                        </span>
                      </span>
                      ${on ? icon('check', 16, 'text-light-primary shrink-0') : icon('add', 16, 'text-light-on-surface-muted shrink-0')}
                    </button>`;
                  }).join('');
                })()}
              </div>
            </div>
          </div>

          <label class="block">
            <span class="block text-label-md text-light-on-surface-variant mb-xs">Target SLA (business days)</span>
            <input id="niSla" type="number" min="1" max="30" value="${node.slaDays || 2}" class="w-28 rounded-sm border border-light-outline-subtle px-sm py-xs text-body-md focus:border-light-primary focus:ring-0">
          </label>
        `}

        <div class="border-t border-light-outline-subtle pt-sm flex flex-col gap-sm">
          <h4 class="text-label-md font-semibold text-light-on-surface">Routing paths</h4>
          <label class="block">
            <span class="flex items-center gap-1.5 text-label-sm font-medium text-[#15803D] mb-xs"><span class="w-2 h-2 rounded-full bg-[#15803D]"></span>On success (next step)</span>
            <select id="niComplete" class="w-full rounded-sm border border-light-outline-subtle px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
              <option value="">Workflow complete</option>
              ${steps.filter((s) => s.id !== node.id).map((s) => `<option value="${s.id}" ${node.onComplete === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </label>
          <label class="block">
            <span class="flex items-center gap-1.5 text-label-sm font-medium text-[#DC2626] mb-xs"><span class="w-2 h-2 rounded-full bg-[#DC2626]"></span>On failure / reject, route to</span>
            <select id="niReject" class="w-full rounded-sm border border-light-outline-subtle px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0">
              <option value="">None (stop workflow)</option>
              ${steps.filter((s) => s.id !== node.id).map((s) => `<option value="${s.id}" ${node.onReject === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </label>
        </div>
      </div>`;
  }

  /* ---------- Actions & Wiring ---------- */
  function recalcSequences(tpl) {
    for (let i = 1; i < tpl.nodes.length; i++) {
      tpl.nodes[i].onComplete = tpl.nodes[i + 1] ? tpl.nodes[i + 1].id : '';
    }
  }

  function render() {
    if (!isAdmin() && S.tab === 'manager') {
      S.tab = 'tasks';
      S.editingTplId = null;
      if (window.KSFlowCanvas) window.KSFlowCanvas.unmount();
    }
    const main = document.getElementById('bareMain');
    if (!main) return;
    main.className = 'flex-1 min-w-0 flex flex-col min-h-0 bg-light-surface';
    main.innerHTML = `${renderTopHeader()}${S.tab === 'tasks' ? renderMyTasks() : renderWorkflowManager()}`;
    bindEvents();
  }

  function bindEvents() {
    const main = document.getElementById('bareMain');
    if (!main) return;

    main.querySelectorAll('[data-wf-tab]').forEach((b) => {
      b.addEventListener('click', () => { S.tab = b.dataset.wfTab; render(); });
    });

    // My Tasks events
    main.querySelectorAll('[data-tf]').forEach((b) => {
      b.addEventListener('click', () => { S.taskFilter = b.dataset.tf; render(); });
    });
    main.querySelectorAll('[data-pick-task]').forEach((b) => {
      b.addEventListener('click', () => { S.selectedTaskId = b.dataset.pickTask; render(); });
    });
    main.querySelectorAll('[data-dtab]').forEach((b) => {
      b.addEventListener('click', () => { S.detailTab = b.dataset.dtab; render(); });
    });
    main.querySelectorAll('[data-tview]').forEach((b) => {
      b.addEventListener('click', () => { S.viewMode = b.dataset.tview; S.relatedDocIdx = 0; render(); });
    });
    const tRelDocSel = document.getElementById('tRelDocSel');
    if (tRelDocSel) tRelDocSel.addEventListener('change', (e) => { S.relatedDocIdx = Number(e.target.value) || 0; render(); });
    const tPrevAsSel = document.getElementById('tPrevAsSel');
    if (tPrevAsSel) tPrevAsSel.addEventListener('change', (e) => { S.previewAs = e.target.value; render(); });
    main.querySelectorAll('[data-toggle-pane]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.dataset.togglePane === 'queue') S.queueOpen = !S.queueOpen;
        if (b.dataset.togglePane === 'details') S.detailsOpen = !S.detailsOpen;
        render();
      });
    });

    main.querySelectorAll('[data-t-rtab]').forEach((b) => {
      b.addEventListener('click', () => {
        S.rightTab = b.dataset.tRtab;
        if (!S.detailsOpen) S.detailsOpen = true;
        render();
      });
    });

    const railToggle = main.querySelector('#tRailTabs [data-rail-toggle]');
    if (railToggle) railToggle.addEventListener('click', () => { KS.toggleRightRail(); render(); });

    // Drag-resizable side panels (left queue & right details rail)
    const wireSplitter = (splitId, paneId, prop, lsKey, dir, minW, maxW, defW) => {
      const sp = document.getElementById(splitId);
      if (!sp) return;
      const applyW = (w) => {
        const clamped = Math.max(minW, Math.min(maxW, Math.round(w)));
        S[prop] = clamped;
        try { localStorage.setItem(lsKey, String(clamped)); } catch (err) { /* ignore */ }
        const pane = document.getElementById(paneId);
        if (pane) pane.style.width = clamped + 'px';
      };
      sp.addEventListener('mousedown', (e) => {
        if (e.target.closest('[data-toggle-pane]')) return;
        const pane = document.getElementById(paneId);
        if (!pane) return;
        e.preventDefault();
        const startX = e.clientX, startW = pane.getBoundingClientRect().width;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        const onMove = (ev) => applyW(startW + (ev.clientX - startX) * dir);
        const onUp = () => {
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      });
      sp.addEventListener('dblclick', (e) => {
        if (e.target.closest('[data-toggle-pane]')) return;
        applyW(defW);
      });
      sp.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); applyW(S[prop] - 20 * dir); }
        if (e.key === 'ArrowRight') { e.preventDefault(); applyW(S[prop] + 20 * dir); }
      });
    };
    wireSplitter('tSplitL', 'tQueue', 'queueW', 'kswf.wL', 1, 240, 520, 340);
    wireSplitter('tSplitR', 'tDetails', 'detailsW', 'kswf.wR', -1, 240, 480, 320);
    const tFltBtn = document.getElementById('tFltBtn');
    if (tFltBtn) tFltBtn.addEventListener('click', () => { S.taskFltOpen = !S.taskFltOpen; render(); });
    const tStatusSel = document.getElementById('taskStatusSel');
    if (tStatusSel) tStatusSel.addEventListener('change', (e) => { S.taskFilter = e.target.value; render(); });
    const tGroupSel = document.getElementById('taskGroupSel');
    if (tGroupSel) tGroupSel.addEventListener('change', (e) => { S.taskGroup = e.target.value; S.taskGrpOpen.clear(); render(); });
    const tClearFlt = document.getElementById('tClearFlt');
    if (tClearFlt) tClearFlt.addEventListener('click', () => { S.taskFilter = 'all'; S.taskType = 'all'; S.taskQuery = ''; S.taskSort = 'urgency'; S.taskGroup = 'none'; S.taskGrpOpen.clear(); render(); });
    main.querySelectorAll('[data-tgrp]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.tgrp;
        if (S.taskGrpOpen.has(k)) S.taskGrpOpen.delete(k); else S.taskGrpOpen.add(k);
        render();
      });
    });
    main.querySelectorAll('[data-task-nav]').forEach((b) => {
      b.addEventListener('click', () => {
        const list = getFilteredTasks();
        const idx = list.findIndex((x) => x.id === S.selectedTaskId);
        const nextIdx = b.dataset.taskNav === 'prev' ? idx - 1 : idx + 1;
        if (nextIdx >= 0 && nextIdx < list.length) {
          S.selectedTaskId = list[nextIdx].id;
          render();
        }
      });
    });
    const ts = document.getElementById('taskSearch');
    if (ts) ts.addEventListener('input', (e) => { S.taskQuery = e.target.value; render(); document.getElementById('taskSearch')?.focus(); });
    const tt = document.getElementById('taskTypeSel');
    if (tt) tt.addEventListener('change', (e) => { S.taskType = e.target.value; render(); });
    const tso = document.getElementById('taskSortSel');
    if (tso) tso.addEventListener('change', (e) => { S.taskSort = e.target.value; render(); });

    const noteForm = document.getElementById('taskNoteForm');
    if (noteForm) {
      noteForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('taskNoteInput');
        const txt = (inp && inp.value || '').trim();
        if (!txt) return;
        const t = S.tasks.find((x) => x.id === S.selectedTaskId);
        if (!t) return;
        t.activity.push({ by: ME, when: '10 Dec 2026, just now', text: txt });
        render();
        KS.toast('Note added to task activity');
      });
    }

    main.querySelectorAll('[data-task-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = S.tasks.find((x) => x.id === S.selectedTaskId);
        if (!t) return;
        const act = b.dataset.taskAct;
        if (act === 'start') {
          t.status = 'in_progress';
          const meA = t.assignees.find((a) => a.name === ME);
          if (meA) meA.status = 'in_progress';
          t.activity.push({ by: ME, when: '10 Dec 2026, just now', text: 'Started task.' });
          render();
          KS.toast(`Started “${t.title}”`);
        } else if (act === 'complete') {
          t.status = 'completed';
          const meA = t.assignees.find((a) => a.name === ME);
          if (meA) meA.status = 'completed';
          t.activity.push({ by: ME, when: '10 Dec 2026, just now', text: 'Completed task and advanced workflow.' });
          render();
          KS.toast(`Completed “${t.title}” — workflow advanced to next step`);
        } else if (act === 'reject') {
          KS.dialog({
            title: `Reject “${t.title}”`,
            confirm: 'Reject & return',
            danger: true,
            body: `<p class="text-body-sm text-light-on-surface-variant mb-sm">Provide a reason so the previous owner knows what to update.</p>
              <textarea id="rejReason" rows="3" placeholder="e.g. Fee table wording needs to match ASIC RG 97 guidance…" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-md focus:border-light-primary focus:ring-0"></textarea>`,
            onConfirm: (box) => {
              const reason = (box.querySelector('#rejReason').value || '').trim();
              if (!reason) { KS.toast('Please enter a rejection reason'); return false; }
              t.status = 'rejected';
              t.activity.push({ by: ME, when: '10 Dec 2026, just now', text: `Rejected and returned: ${reason}` });
              render();
              KS.toast(`Returned “${t.title}” to previous step`);
            },
          });
        } else if (act === 'reassign') {
          KS.dialog({
            title: `Reassign “${t.title}”`,
            confirm: 'Reassign',
            body: `<div class="flex flex-col gap-md">
              ${KS.selectField('raOwner', 'Assign to', ROLES, 'Sarah Chen')}
              <label class="block"><span class="block text-label-md text-light-on-surface-variant mb-xs">Handover note (optional)</span>
                <textarea id="raNote" rows="2" placeholder="Add context for the new assignee…" class="w-full rounded-sm border border-light-outline px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0"></textarea></label>
            </div>`,
            onConfirm: (box) => {
              const who = box.querySelector('#raOwner').value;
              const note = (box.querySelector('#raNote').value || '').trim();
              if (!t.assignees.some((a) => a.name === who)) t.assignees.unshift({ name: who, status: 'pending' });
              t.activity.push({ by: ME, when: '10 Dec 2026, just now', text: `Reassigned to ${who}${note ? ': ' + note : ''}.` });
              render();
              KS.toast(`Reassigned task to ${who}`);
            },
          });
        }
      });
    });

    // Workflow Manager events
    main.querySelectorAll('[data-mgr-view]').forEach((b) => {
      b.addEventListener('click', () => { S.mgrView = b.dataset.mgrView; S.selectedInstanceId = null; render(); });
    });
    main.querySelectorAll('[data-open-instance]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        S.mgrView = 'instances';
        S.selectedInstanceId = b.dataset.openInstance;
        render();
      });
    });
    const instBack = main.querySelector('[data-inst-back]');
    if (instBack) instBack.addEventListener('click', () => { S.selectedInstanceId = null; render(); });
    const tpls = document.getElementById('tplSearch');
    if (tpls) tpls.addEventListener('input', (e) => { S.tplQuery = e.target.value; render(); document.getElementById('tplSearch')?.focus(); });
    const tplt = document.getElementById('tplTypeSel');
    if (tplt) tplt.addEventListener('change', (e) => { S.tplType = e.target.value; render(); });
    const tpla = document.getElementById('tplAutoSel');
    if (tpla) tpla.addEventListener('change', (e) => { S.tplAuto = e.target.value; render(); });

    const isrch = document.getElementById('instSearch');
    if (isrch) isrch.addEventListener('input', (e) => { S.instQuery = e.target.value; render(); document.getElementById('instSearch')?.focus(); });
    const itpl = document.getElementById('instTplSel');
    if (itpl) itpl.addEventListener('change', (e) => { S.instTpl = e.target.value; render(); });
    const ist = document.getElementById('instStatusSel');
    if (ist) ist.addEventListener('change', (e) => { S.instStatus = e.target.value; render(); });

    main.querySelectorAll('[data-inst-toggle]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const w = S.instances.find((x) => x.id === b.dataset.instToggle);
        if (!w) return;
        w.status = w.status === 'paused' ? 'in_progress' : 'paused';
        if (w.contentState === 'paused' || w.contentState === 'in_progress') {
          w.contentState = w.status === 'paused' ? 'paused' : 'in_progress';
        }
        render();
        KS.toast(`${w.status === 'paused' ? 'Paused' : 'Resumed'} workflow for “${w.docTitle}”`);
      });
    });

    main.querySelectorAll('[data-open-builder]').forEach((b) => {
      b.addEventListener('click', () => {
        S.tab = 'manager';
        S.editingTplId = b.dataset.openBuilder;
        S.selectedNodeId = null;
        S.builderZoom = 100;
        render();
      });
    });

    main.querySelectorAll('[data-dup-tpl]').forEach((b) => {
      b.addEventListener('click', () => {
        const src = S.templates.find((x) => x.id === b.dataset.dupTpl);
        if (!src) return;
        const copy = JSON.parse(JSON.stringify(src));
        copy.id = 'tpl-' + Math.floor(400 + Math.random() * 500);
        copy.code = String(360 + S.templates.length);
        copy.title = src.title + ' (Copy)';
        copy.activeInstances = 0;
        copy.updatedAt = '10 Dec 2026';
        copy.updatedBy = ME;
        S.templates.unshift(copy);
        render();
        KS.toast(`Duplicated “${src.title}”`);
      });
    });

    main.querySelectorAll('[data-exp-tpl]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = S.templates.find((x) => x.id === b.dataset.expTpl);
        if (!t) return;
        const blob = new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${t.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.workflow.json`;
        a.click(); URL.revokeObjectURL(url);
        KS.toast(`Exported “${t.title}” as JSON`);
      });
    });

    main.querySelectorAll('[data-mgr-act]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.mgrAct === 'new-tpl') {
          const id = 'tpl-' + Date.now();
          const nt = {
            id,
            code: String(360 + S.templates.length),
            title: 'Untitled workflow template',
            description: 'Describe when this workflow should be used.',
            contentType: 'document',
            autoApply: false,
            activeInstances: 0,
            updatedAt: '10 Dec 2026',
            updatedBy: ME,
            nodes: [
              { id: 'n-start', type: 'start', name: 'Start' },
              { id: 'n-1', type: 'human', name: 'Initial review', assignees: [ME], slaDays: 2, instructions: 'Review content and approve or return.', onComplete: '', onReject: '' },
            ],
          };
          S.templates.unshift(nt);
          S.editingTplId = id;
          S.selectedNodeId = 'n-1';
          render();
          KS.toast('Created new workflow template');
        } else if (b.dataset.mgrAct === 'import-tpl') {
          KS.toast('Select a .workflow.json file to import (prototype stub)');
        }
      });
    });

    // Builder events
    const tpl = S.editingTplId ? S.templates.find((x) => x.id === S.editingTplId) : null;
    if (tpl) {
      const bindInput = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('input', (e) => fn(e.target.value)); };
      bindInput('bldTitle', (v) => { tpl.title = v; });
      bindInput('bldDesc', (v) => { tpl.description = v; });
      const bct = document.getElementById('bldContentType');
      if (bct) bct.addEventListener('change', (e) => { tpl.contentType = e.target.value; render(); });
      const baa = document.getElementById('bldAutoApply');
      if (baa) baa.addEventListener('change', (e) => { tpl.autoApply = e.target.checked; render(); });

      main.querySelectorAll('[data-pick-node]').forEach((b) => {
        b.addEventListener('click', () => { S.selectedNodeId = b.dataset.pickNode; render(); });
      });

      const flowHost = document.getElementById('wfFlowHost');
      const actionLabels = Object.fromEntries(SYSTEM_ACTIONS.map((a) => [a.id, a.label]));
      const syncFlow = () => {
        if (!flowHost || !window.KSFlowCanvas) return;
        S.nodePositions = S.nodePositions || {};
        S.nodePositions[tpl.id] = S.nodePositions[tpl.id] || {};
        window.KSFlowCanvas.mount(flowHost, {
          tpl: { ...tpl, nodes: tpl.nodes.map((n) => ({ ...n })) },
          selectedNodeId: S.selectedNodeId,
          focusNodeId: S.focusNodeId || null,
          posMap: S.nodePositions[tpl.id],
          actionLabels,
          onSelectNode: (id) => {
            S.selectedNodeId = id;
            S.assigneeQ = '';
            refreshInspector();
            syncFlow();
          },
          onFocusHandled: () => { S.focusNodeId = null; },
          onNodeDragStop: (id, pos) => { S.nodePositions[tpl.id][id] = pos; },
          onConnectEdge: ({ source, sourceHandle, target }) => {
            const src = tpl.nodes.find((n) => n.id === source);
            if (!src || src.type === 'start' || target === source) return;
            if (sourceHandle === 'reject') {
              if (target === 'wf-end') return;
              src.onReject = target;
              KS.toast(`Connected failure / reject path from “${src.name}”`);
            } else {
              src.onComplete = target === 'wf-end' ? '' : target;
              KS.toast(`Connected success path from “${src.name}”`);
            }
            refreshInspector();
            syncFlow();
          },
          onDeleteEdge: (edge) => {
            const srcId = edge.data?.sourceId || edge.source;
            const src = tpl.nodes.find((n) => n.id === srcId);
            if (!src || src.type === 'start') return;
            if (edge.data?.kind === 'reject' || edge.sourceHandle === 'reject') {
              src.onReject = '';
              KS.toast(`Removed failure / reject path from “${src.name}”`);
            } else {
              src.onComplete = '';
              KS.toast(`Removed success path from “${src.name}” — routes to workflow complete`);
            }
            refreshInspector();
            syncFlow();
          },
        });
      };

      const refreshInspector = () => {
        const aside = document.getElementById('wfNodeInspector');
        if (!aside) return;
        const steps = tpl.nodes.filter((n) => n.type !== 'start');
        const selNode = tpl.nodes.find((n) => n.id === S.selectedNodeId) || null;
        aside.innerHTML = selNode ? renderNodeInspector(tpl, selNode, steps) : `<p class="text-body-sm text-light-on-surface-muted">Select a task on the canvas to edit its properties.</p>`;
        bindInspectorEvents();
      };

      const bindInspectorEvents = () => {
        const aside = document.getElementById('wfNodeInspector');
        if (!aside) return;
        const node = tpl.nodes.find((n) => n.id === S.selectedNodeId);
        if (!node || node.type === 'start') return;

        const niName = document.getElementById('niName');
        if (niName) niName.addEventListener('change', (e) => { node.name = e.target.value.trim() || node.name; syncFlow(); });
        const niAction = document.getElementById('niAction');
        if (niAction) niAction.addEventListener('change', (e) => {
          node.action = e.target.value;
          node.params = {};
          const found = SYSTEM_ACTIONS.find((a) => a.id === node.action);
          if (found) node.name = found.label;
          refreshInspector();
          syncFlow();
        });
        aside.querySelectorAll('[data-sys-param]').forEach((el) => {
          const ev = el.type === 'text' || el.type === 'number' ? 'input' : 'change';
          el.addEventListener(ev, () => {
            node.params = node.params || {};
            node.params[el.dataset.sysParam] = el.type === 'checkbox' ? el.checked : (el.type === 'number' ? Number(el.value) : el.value);
          });
        });
        const niInstr = document.getElementById('niInstr');
        if (niInstr) niInstr.addEventListener('change', (e) => { node.instructions = e.target.value; });
        const niSla = document.getElementById('niSla');
        if (niSla) niSla.addEventListener('change', (e) => { node.slaDays = Math.max(1, Number(e.target.value) || 1); syncFlow(); });
        const niComp = document.getElementById('niComplete');
        if (niComp) niComp.addEventListener('change', (e) => { node.onComplete = e.target.value; syncFlow(); });
        const niRej = document.getElementById('niReject');
        if (niRej) niRej.addEventListener('change', (e) => { node.onReject = e.target.value; syncFlow(); });

        const niAQ = document.getElementById('niAssigneeQ');
        if (niAQ) {
          niAQ.addEventListener('input', (e) => {
            S.assigneeQ = e.target.value;
            const pos = e.target.selectionStart;
            refreshInspector();
            const nextInput = document.getElementById('niAssigneeQ');
            if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(pos, pos); }
          });
        }

        aside.querySelectorAll('[data-toggle-assignee]').forEach((b) => {
          b.addEventListener('click', () => {
            const r = b.dataset.toggleAssignee;
            node.assignees = node.assignees || [];
            const i = node.assignees.indexOf(r);
            if (i >= 0) node.assignees.splice(i, 1); else node.assignees.push(r);
            refreshInspector();
            syncFlow();
          });
        });

        aside.querySelectorAll('[data-quorum-val]').forEach((sel) => {
          sel.addEventListener('change', () => {
            node.groupQuorums = node.groupQuorums || {};
            node.groupQuorums[sel.dataset.quorumVal] = Number(sel.value);
          });
        });

        aside.querySelectorAll('[data-node-act]').forEach((b) => {
          b.addEventListener('click', () => {
            const act = b.dataset.nodeAct;
            const idx = tpl.nodes.findIndex((n) => n.id === node.id);
            if (act === 'up' && idx > 1) {
              [tpl.nodes[idx - 1], tpl.nodes[idx]] = [tpl.nodes[idx], tpl.nodes[idx - 1]];
              recalcSequences(tpl);
              refreshInspector();
              syncFlow();
            } else if (act === 'down' && idx < tpl.nodes.length - 1) {
              [tpl.nodes[idx + 1], tpl.nodes[idx]] = [tpl.nodes[idx], tpl.nodes[idx + 1]];
              recalcSequences(tpl);
              refreshInspector();
              syncFlow();
            } else if (act === 'delete') {
              tpl.nodes.splice(idx, 1);
              tpl.nodes.forEach((n) => { if (n.onReject === node.id) n.onReject = ''; });
              recalcSequences(tpl);
              S.selectedNodeId = tpl.nodes[Math.min(idx, tpl.nodes.length - 1)]?.id || null;
              refreshInspector();
              syncFlow();
              KS.toast(`Removed step “${node.name}”`);
            }
          });
        });
      };

      if (flowHost) {
        if (window.KSFlowCanvas) syncFlow();
        else window.addEventListener('ksflow-ready', syncFlow, { once: true });
      }
      bindInspectorEvents();

      main.querySelectorAll('[data-builder-act]').forEach((b) => {
        b.addEventListener('click', () => {
          const act = b.dataset.builderAct;
          if (act === 'back') { if (window.KSFlowCanvas) window.KSFlowCanvas.unmount(); S.editingTplId = null; render(); }
          else if (act === 'save') { tpl.updatedAt = '10 Dec 2026'; tpl.updatedBy = ME; KS.toast(`Saved workflow template “${tpl.title}”`); }
          else if (act === 'recalc') { recalcSequences(tpl); render(); KS.toast('Workflow sequences recalculated'); }
          else if (act === 'auto-layout') { S.nodePositions = S.nodePositions || {}; S.nodePositions[tpl.id] = {}; render(); KS.toast('Reset canvas layout'); }
          else if (act === 'add-human') {
            const nid = 'n-' + Date.now();
            tpl.nodes.push({ id: nid, type: 'human', name: 'New review task', assignees: [ME], slaDays: 2, instructions: 'Review and sign off.', onComplete: '', onReject: '' });
            recalcSequences(tpl);
            S.selectedNodeId = nid;
            S.focusNodeId = nid;
            render();
          } else if (act === 'add-system') {
            const nid = 'n-' + Date.now();
            tpl.nodes.push({ id: nid, type: 'system', name: 'Lock content for sign-off', action: 'lock_content', onComplete: '', onReject: '' });
            recalcSequences(tpl);
            S.selectedNodeId = nid;
            S.focusNodeId = nid;
            render();
          }
        });
      });
    }
  }

  window.KSWorkflows = {
    mount() {
      KS.mountShell('My tasks', { bare: true });
      window.addEventListener('ks-role-change', () => render());
      render();
    },
  };
})();

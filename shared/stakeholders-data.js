/* Objective Keystone prototype — Stakeholder Management sample data & store */
(function () {
  'use strict';

  const STORE_KEY = 'ks.stakeholders.v2';

  const COLUMNS = [
    { id: 'id', label: 'Person ID', defaultHidden: false },
    { id: 'username', label: 'User ID', defaultHidden: false },
    { id: 'fullName', label: 'Full Name', defaultHidden: false },
    { id: 'organisation', label: 'Organisation', defaultHidden: false },
    { id: 'personType', label: 'Person Type', defaultHidden: false },
    { id: 'email', label: 'Email', defaultHidden: false },
    { id: 'preferredContact', label: 'Preferred Contact', defaultHidden: false },
    { id: 'statutory', label: 'Statutory', defaultHidden: false },
    { id: 'groups', label: 'Groups', defaultHidden: false },
    { id: 'subjects', label: 'Subject Tags', defaultHidden: false },
    { id: 'phone', label: 'Phone Number', defaultHidden: true },
    { id: 'postcode', label: 'Postcode', defaultHidden: true },
    { id: 'status', label: 'Status', defaultHidden: false },
    { id: 'modified', label: 'Last Modified', defaultHidden: true },
  ];

  const METADATA_FORMS = [
    {
      id: 'mf-stat-profile',
      name: 'Statutory Body & Consultation Profile',
      category: 'Governance',
      description: 'Regulatory classification, consultation remit, geographic coverage, and service-level expectations.',
      pages: [
        {
          id: 'p1', title: '1. Classification & Remit',
          fields: [
            { id: 'bodyCategory', label: 'Body category', type: 'select', options: ['Specific consultation body', 'General consultation body', 'Duty to cooperate body', 'Neighbouring authority', 'Non-statutory'] },
            { id: 'legislationRef', label: 'Enabling legislation reference', type: 'text', placeholder: 'e.g. Town & Country Planning (Local Planning) Regs 2012' },
            { id: 'wardArea', label: 'Ward / geographic remit', type: 'text', placeholder: 'e.g. District-wide, North Ward' },
            { id: 'priorityTier', label: 'Notification priority', type: 'radio', options: ['High', 'Standard', 'Low'] },
            { id: 'crossBoundary', label: 'Cross-boundary duty to cooperate applies', type: 'checkbox' },
          ],
        },
        {
          id: 'p2', title: '2. Technical Domains',
          fields: [
            { id: 'domains', label: 'Technical areas of interest', type: 'multicheck', options: ['Flood risk & drainage', 'Biodiversity & ecology', 'Historic environment', 'Strategic highways', 'Water & wastewater', 'Air quality & noise', 'Affordable housing'] },
            { id: 'minNoticeDays', label: 'Minimum consultation notice (days)', type: 'number', placeholder: '28' },
            { id: 'slaResponseDays', label: 'Expected response turnaround (days)', type: 'number', placeholder: '21' },
            { id: 'gisFormat', label: 'Preferred GIS / spatial data format', type: 'select', options: ['Shapefile (.shp)', 'GeoJSON', 'GeoPackage', 'PDF maps only', 'Not required'] },
          ],
        },
        {
          id: 'p3', title: '3. Sign-off & Escalation',
          fields: [
            { id: 'leadOfficer', label: 'Lead technical officer', type: 'text', placeholder: 'Full name' },
            { id: 'escalationEmail', label: 'Escalation mailbox', type: 'text', placeholder: 'planning.escalations@...' },
            { id: 'lastReviewDate', label: 'Last profile review date', type: 'date' },
            { id: 'remitNotes', label: 'Special handling instructions', type: 'textarea', placeholder: 'Any specific consultation pack requirements or committee cycles…' },
          ],
        },
      ],
    },
    {
      id: 'mf-site-promo',
      name: 'Land & Site Promotion Submission',
      category: 'Planning & Sites',
      description: 'Call for Sites / SHELAA metadata for landowners, developers, and planning agents.',
      pages: [
        {
          id: 'p1', title: '1. Site Identification',
          fields: [
            { id: 'siteRef', label: 'Site reference ID', type: 'text', placeholder: 'e.g. SHELAA-2026-041' },
            { id: 'siteName', label: 'Site name / location', type: 'text', placeholder: 'Land north of Station Road' },
            { id: 'siteAreaHa', label: 'Gross site area (hectares)', type: 'number', placeholder: '4.5' },
            { id: 'ownership', label: 'Land ownership status', type: 'select', options: ['Sole owner', 'Multiple owners (agreed)', 'Option / promotion agreement', 'Public sector', 'Unknown'] },
            { id: 'currentUse', label: 'Current land use', type: 'select', options: ['Agricultural', 'Brownfield / industrial', 'Residential', 'Commercial / retail', 'Open space', 'Mixed'] },
          ],
        },
        {
          id: 'p2', title: '2. Proposed Development',
          fields: [
            { id: 'proposedUses', label: 'Proposed uses', type: 'multicheck', options: ['Market housing', 'Affordable housing', 'Older persons housing', 'Employment / industrial', 'Retail / leisure', 'Community / education', 'Renewable energy'] },
            { id: 'estDwellings', label: 'Estimated dwelling yield', type: 'number', placeholder: '120' },
            { id: 'deliveryWindow', label: 'Expected delivery timeframe', type: 'select', options: ['0–5 years', '6–10 years', '11–15 years', 'Beyond 15 years'] },
            { id: 'promoterRole', label: 'Stakeholder role on site', type: 'radio', options: ['Landowner', 'Developer', 'Planning agent', 'Objector / neighbour'] },
          ],
        },
        {
          id: 'p3', title: '3. Constraints & Evidence',
          fields: [
            { id: 'floodZone', label: 'Flood zone', type: 'select', options: ['Zone 1', 'Zone 2', 'Zone 3a', 'Zone 3b', 'Mixed'] },
            { id: 'heritageImpact', label: 'Within or adjacent to conservation area / listed building', type: 'checkbox' },
            { id: 'greenBelt', label: 'Site lies within Green Belt', type: 'checkbox' },
            { id: 'submissionDate', label: 'Promotion submission date', type: 'date' },
            { id: 'evidenceSummary', label: 'Supporting technical studies', type: 'textarea', placeholder: 'Transport assessment, ecological survey, viability appraisal…' },
          ],
        },
      ],
    },
    {
      id: 'mf-gdpr',
      name: 'Consultation & GDPR Consent',
      category: 'Governance',
      description: 'Lawful basis, publication preferences, and retention schedule for personal data.',
      pages: [
        {
          id: 'p1', title: '1. Consent & Basis',
          fields: [
            { id: 'consentBasis', label: 'Lawful basis', type: 'select', options: ['Consent', 'Public task', 'Statutory obligation', 'Legitimate interest'] },
            { id: 'consentDate', label: 'Consent recorded date', type: 'date' },
            { id: 'consentSource', label: 'How consent was captured', type: 'select', options: ['Online portal registration', 'Signed paper form', 'Email confirmation', 'Migrated statutory list'] },
            { id: 'publishName', label: 'Publish name alongside comments', type: 'checkbox' },
            { id: 'publishOrg', label: 'Publish organisation name', type: 'checkbox' },
          ],
        },
        {
          id: 'p2', title: '2. Retention & Redaction',
          fields: [
            { id: 'retentionDate', label: 'Next retention review date', type: 'date' },
            { id: 'redactAddress', label: 'Always redact personal address in public reports', type: 'checkbox' },
            { id: 'retentionNote', label: 'Retention review note', type: 'textarea', placeholder: 'e.g. Review at next Local Plan cycle' },
          ],
        },
      ],
    },
    {
      id: 'mf-access',
      name: 'Accessibility & Communication Needs',
      category: 'Accessibility',
      description: 'Alternative formats, language preferences, and reasonable adjustments for events.',
      pages: [
        {
          id: 'p1', title: '1. Adjustments',
          fields: [
            { id: 'altFormat', label: 'Alternative format required', type: 'select', options: ['None', 'Large print', 'Easy Read', 'Braille', 'Audio'] },
            { id: 'language', label: 'Preferred language', type: 'text', placeholder: 'e.g. English, Welsh' },
            { id: 'hearingSupport', label: 'Requires hearing / event support', type: 'checkbox' },
            { id: 'accessNotes', label: 'Additional accessibility notes', type: 'textarea', placeholder: 'Step-free venue access, British Sign Language interpreter…' },
          ],
        },
      ],
    },
    {
      id: 'mf-hearing',
      name: 'Examination & Hearing Participation',
      category: 'Consultation',
      description: 'Tracks requests to appear at independent examination hearing sessions.',
      pages: [
        {
          id: 'p1', title: '1. Hearing Request',
          fields: [
            { id: 'wantsToAppear', label: 'Requested to participate in oral hearing', type: 'checkbox' },
            { id: 'matters', label: 'Examination matters', type: 'multicheck', options: ['Matter 1: Legal compliance', 'Matter 2: Housing need', 'Matter 3: Green Belt', 'Matter 4: Transport', 'Matter 5: Environment'] },
            { id: 'repName', label: 'Counsel / spokesperson name', type: 'text', placeholder: 'If represented at hearing' },
            { id: 'statementDate', label: 'Hearing statement received date', type: 'date' },
          ],
        },
      ],
    },
  ];

  const SEED = {
    groups: [
      { id: 'grp-stat', name: 'Statutory Consultees', description: 'Bodies that must be consulted under planning regulations.', created: '2025-03-10' },
      { id: 'grp-parish', name: 'Local Parish Councils', description: 'Town and parish council clerks within the district.', created: '2025-03-12' },
      { id: 'grp-env', name: 'Environmental Agencies', description: 'Environment, heritage and water authorities.', created: '2025-04-02' },
      { id: 'grp-agents', name: 'Planning Agents', description: 'Registered planning consultants acting on behalf of consultees.', created: '2025-05-18' },
      { id: 'grp-res', name: 'Resident Associations', description: 'Community groups and neighbourhood forums.', created: '2025-06-09' },
      { id: 'grp-aag', name: 'MasterTrust AAG – All consultees', description: 'Large employer & super plan group for batch publishing (test multi-page & bulk add/remove).', created: '2025-07-01' },
    ],
    subjects: [
      { id: 'sub-housing', name: 'Housing & Growth' },
      { id: 'sub-transport', name: 'Transport & Infrastructure' },
      { id: 'sub-heritage', name: 'Heritage & Conservation' },
      { id: 'sub-env', name: 'Green Belt & Environment' },
      { id: 'sub-retail', name: 'Retail & Town Centres' },
      { id: 'sub-flood', name: 'Flood Risk' },
    ],
    views: [
      { id: 'default', name: 'Default', system: true, hiddenCols: ['phone', 'postcode', 'modified'] },
      { id: 'statutory', name: 'Statutory contacts', system: false, hiddenCols: ['subjects', 'postcode', 'modified'], filters: { statutory: 'yes' } },
      { id: 'postal', name: 'Postal mailout list', system: false, hiddenCols: ['email', 'groups', 'subjects', 'modified'], filters: { preferredContact: 'Post' } },
    ],
    stakeholders: [
      {
        id: 'STK-1001', historicalId: 'HIST-00412', oldId: '412', username: 'e.whitaker', title: 'Dr', givenName: 'Eleanor', familyName: 'Whitaker',
        organisation: 'Environment Agency', position: 'Senior Flood Risk Advisor', personType: 'Consultee', statutory: true, status: 'Active',
        email: 'eleanor.whitaker@env-agency.example.gov', phone: '+44 20 7946 0192', mobile: '+44 7700 900192', notify: true,
        address1: 'Horizon House, Deanery Road', address2: '', address3: '', town: 'Bristol', postcode: 'BS1 5AH', country: 'United Kingdom', language: 'English', timezone: 'Europe/London', addressType: 'Work',
        preferredContact: 'Email', emailFormat: 'HTML', emailFrequency: 'Immediately', noCommentEmails: false,
        groups: ['grp-stat', 'grp-env'], subjects: ['sub-env', 'sub-flood'],
        agentId: '', notes: 'Primary statutory contact for flood risk and water quality assessments.',
        metadata: {
          'mf-stat-profile': {
            bodyCategory: 'Specific consultation body',
            legislationRef: 'Town & Country Planning (Local Planning) Regs 2012',
            wardArea: 'District-wide',
            priorityTier: 'High',
            crossBoundary: true,
            domains: ['Flood risk & drainage', 'Biodiversity & ecology', 'Water & wastewater'],
            minNoticeDays: '28',
            slaResponseDays: '21',
            gisFormat: 'GeoJSON',
            leadOfficer: 'Dr Eleanor Whitaker',
            escalationEmail: 'flood.planning@env-agency.example.gov',
            lastReviewDate: '2026-11-01',
          },
          'mf-gdpr': { consentBasis: 'Statutory obligation', consentDate: '2025-03-11', consentSource: 'Migrated statutory list', publishName: true, publishOrg: true, redactAddress: true, retentionNote: 'Statutory body — retain for plan period' },
          'mf-access': { altFormat: 'None', language: 'English', hearingSupport: false },
        },
        created: '2025-03-11', modified: '2026-12-08',
        comments: [
          { event: 'Local Plan Regulation 19 Consultation', number: 'LP-19-042', point: 'Policy ENV4: Flood Risk Management', status: 'Reviewed', date: '2026-11-14' },
          { event: 'Design Code SPD Draft', number: 'DC-018', point: 'Section 3.2 Sustainable Drainage', status: 'Accepted', date: '2026-09-22' },
        ],
      },
      {
        id: 'STK-1002', oldId: 'OLD-419', username: 'm.henderson', title: 'Mr', givenName: 'Marcus', familyName: 'Henderson',
        organisation: 'Historic England', personType: 'Consultee', statutory: true, status: 'Active',
        email: 'm.henderson@historic-england.example.org', phone: '+44 121 625 6800',
        address1: 'The Axis, 10 Holliday Street', address2: '', address3: '', town: 'Birmingham', postcode: 'B1 1TG', addressType: 'Work',
        preferredContact: 'Email', emailFormat: 'HTML', emailFrequency: 'Daily digest', noCommentEmails: false,
        groups: ['grp-stat', 'grp-env'], subjects: ['sub-heritage', 'sub-retail'],
        agentId: '', notes: 'Covers listed buildings and conservation areas.',
        created: '2025-03-11', modified: '2026-12-03',
        comments: [
          { event: 'Local Plan Regulation 19 Consultation', number: 'LP-19-087', point: 'Policy HER1: Historic Environment', status: 'Submitted', date: '2026-11-19' },
        ],
      },
      {
        id: 'STK-1003', oldId: '', username: 's.patel.agent', title: 'Ms', givenName: 'Sunita', familyName: 'Patel',
        organisation: 'Alder & Finch Planning LLP', personType: 'Agent', statutory: false, status: 'Active',
        email: 'sunita.patel@alderfinch.example.com', phone: '+44 161 496 0411',
        address1: '14 King Street', address2: 'Suite 4B', address3: '', town: 'Manchester', postcode: 'M2 6AG', addressType: 'Work',
        preferredContact: 'Email', emailFormat: 'HTML', emailFrequency: 'Immediately', noCommentEmails: false,
        groups: ['grp-agents'], subjects: ['sub-housing', 'sub-transport'],
        agentId: '', notes: 'Represents regional housebuilders and landowners.',
        created: '2025-05-20', modified: '2026-12-11',
        comments: [
          { event: 'Local Plan Regulation 19 Consultation', number: 'LP-19-115', point: 'Policy H1: Housing Allocations', status: 'Under review', date: '2026-11-28' },
        ],
      },
      {
        id: 'STK-1004', oldId: 'OLD-502', username: 'g.brennan', title: 'Mr', givenName: 'Graham', familyName: 'Brennan',
        organisation: 'Northgate Developments Ltd', personType: 'Consultee', statutory: false, status: 'Active',
        email: 'g.brennan@northgatedev.example.com', phone: '+44 161 496 0820',
        address1: '22 Station Road', address2: '', address3: '', town: 'Wilmslow', postcode: 'SK9 1BU', addressType: 'Work',
        preferredContact: 'Email', emailFormat: 'Plain text', emailFrequency: 'When the consultation event closes', noCommentEmails: true,
        groups: [], subjects: ['sub-housing'],
        agentId: 'STK-1003', notes: 'All formal notices also copied to agent Sunita Patel.',
        created: '2025-06-01', modified: '2026-11-29',
        comments: [],
      },
      {
        id: 'STK-1005', oldId: 'OLD-288', username: 'h.aldridge', title: 'Mrs', givenName: 'Helen', familyName: 'Aldridge',
        organisation: 'Littleton Parish Council', personType: 'Consultee', statutory: true, status: 'Active',
        email: 'clerk@littleton-pc.example.gov', phone: '+44 1962 840 112',
        address1: 'Parish Office, Village Hall', address2: 'Main Road', address3: 'Littleton', town: 'Winchester', postcode: 'SO22 6QH', addressType: 'Work',
        preferredContact: 'Post', emailFormat: 'HTML', emailFrequency: 'Daily digest', noCommentEmails: false,
        groups: ['grp-stat', 'grp-parish'], subjects: ['sub-housing', 'sub-transport', 'sub-env'],
        agentId: '', notes: 'Requests printed consultation packs by post for parish meetings.',
        created: '2025-03-14', modified: '2026-12-01',
        comments: [
          { event: 'Local Plan Regulation 19 Consultation', number: 'LP-19-019', point: 'Policy T2: Rural Bus Corridors', status: 'Reviewed', date: '2026-11-10' },
        ],
      },
      {
        id: 'STK-1006', oldId: '', username: 'd.okafor', title: 'Mr', givenName: 'David', familyName: 'Okafor',
        organisation: 'National Highways', personType: 'Consultee', statutory: true, status: 'Active',
        email: 'david.okafor@nationalhighways.example.gov', phone: '+44 300 123 5000',
        address1: 'Bridge House, 1 Walnut Tree Close', address2: '', address3: '', town: 'Guildford', postcode: 'GU1 4LZ', addressType: 'Work',
        preferredContact: 'Email', emailFormat: 'HTML', emailFrequency: 'Immediately', noCommentEmails: false,
        groups: ['grp-stat'], subjects: ['sub-transport'],
        agentId: '', notes: 'Strategic road network impacts.',
        created: '2025-03-15', modified: '2026-12-10',
        comments: [
          { event: 'Local Plan Regulation 19 Consultation', number: 'LP-19-103', point: 'Policy T1: Junction Capacity', status: 'Submitted', date: '2026-11-25' },
        ],
      },
      {
        id: 'STK-1007', oldId: 'OLD-610', username: 'c.morrison', title: 'Ms', givenName: 'Claire', familyName: 'Morrison',
        organisation: 'Westbridge Residents Association', personType: 'Consultee', statutory: false, status: 'Active',
        email: 'chair@westbridge-ra.example.org', phone: '+44 117 496 0234',
        address1: '8 Oakfield Terrace', address2: '', address3: '', town: 'Westbridge', postcode: 'BS8 2AP', addressType: 'Home',
        preferredContact: 'Email', emailFormat: 'HTML', emailFrequency: 'Daily digest', noCommentEmails: false,
        groups: ['grp-res'], subjects: ['sub-housing', 'sub-retail', 'sub-heritage'],
        agentId: '', notes: 'Active neighbourhood forum; coordinates joint community responses.',
        created: '2025-06-11', modified: '2026-12-06',
        comments: [
          { event: 'Design Code SPD Draft', number: 'DC-051', point: 'Section 2.4 Building Heights', status: 'Reviewed', date: '2026-10-04' },
        ],
      },
      {
        id: 'STK-1008', oldId: 'OLD-199', username: 'r.gallagher', title: 'Mr', givenName: 'Robert', familyName: 'Gallagher',
        organisation: '', personType: 'Consultee', statutory: false, status: 'Inactive',
        email: 'r.gallagher@example.net', phone: '+44 118 496 0901',
        address1: '41 Meadow Lane', address2: '', address3: '', town: 'Reading', postcode: 'RG1 4PT', addressType: 'Home',
        preferredContact: 'No further contact', emailFormat: 'Plain text', emailFrequency: 'When the consultation event closes', noCommentEmails: true,
        groups: ['grp-res'], subjects: ['sub-env'],
        agentId: '', notes: 'Requested no further consultation mailings on 2026-10-12.',
        created: '2024-11-04', modified: '2026-10-12',
        comments: [],
      },
      {
        id: 'STK-1009', oldId: '', username: 't.kowalski', title: 'Mr', givenName: 'Tomasz', familyName: 'Kowalski',
        organisation: 'Kowalski Urban Design', personType: 'Agent', statutory: false, status: 'Active',
        email: 'tomasz@kowalski-ud.example.com', phone: '+44 20 7946 0755',
        address1: '95 Clerkenwell Road', address2: '', address3: '', town: 'London', postcode: 'EC1R 5BX', addressType: 'Work',
        preferredContact: 'Phone', emailFormat: 'HTML', emailFrequency: 'Immediately', noCommentEmails: false,
        groups: ['grp-agents'], subjects: ['sub-retail', 'sub-heritage'],
        agentId: '', notes: 'Prefers a brief phone call ahead of site allocation hearings.',
        created: '2025-08-22', modified: '2026-12-12',
        comments: [],
      },
      {
        id: 'STK-1010', oldId: 'OLD-305', username: 'p.nair.water', title: 'Ms', givenName: 'Priya', familyName: 'Subramanian',
        organisation: 'Thames Water Utilities', personType: 'Consultee', statutory: true, status: 'Active',
        email: 'dev.planning@thameswater.example.com', phone: '+44 20 3577 9998',
        address1: 'Clearwater Court, Vastern Road', address2: '', address3: '', town: 'Reading', postcode: 'RG1 8DB', addressType: 'Work',
        preferredContact: 'Post', emailFormat: 'HTML', emailFrequency: 'Daily digest', noCommentEmails: false,
        groups: ['grp-stat', 'grp-env'], subjects: ['sub-flood', 'sub-transport'],
        agentId: '', notes: 'Water and wastewater infrastructure capacity responses.',
        created: '2025-03-18', modified: '2026-11-30',
        comments: [
          { event: 'Local Plan Regulation 19 Consultation', number: 'LP-19-064', point: 'Policy INF3: Water Supply', status: 'Accepted', date: '2026-11-16' },
        ],
      },
    ],
  };

  function load() {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    const fresh = structuredClone(SEED);
    /* Add realistic employer/plan stakeholders matching customer feedback (distinct Person IDs & User IDs for similar names + large group pagination) */
    const extras = [
      ['94769', 'IOOF Pension', 'IOOF', 'Pension', 'Insignia Financial', []],
      ['94801', 'CIMIC_CPB', 'CPB', 'Cimic', 'CIMIC Group', ['grp-aag']],
      ['94802', 'CIMIC_UGL', 'UGL', 'Cimic', 'CIMIC Group', ['grp-aag']],
      ['94803', 'CIMIC_SEDGMAN', 'Sedgman', 'Cimic', 'CIMIC Group', ['grp-aag']],
      ['94810', 'BHP_IRON', 'Iron Ore Plan', 'BHP', 'BHP Billiton', ['grp-aag']],
      ['94811', 'BHP_COAL', 'BMA Coal Plan', 'BHP', 'BHP Billiton', ['grp-aag']],
      ['94812', 'BHP_CORP', 'Corporate Plan', 'BHP', 'BHP Billiton', ['grp-aag']],
      ['94813', 'BHP_NICKEL', 'Nickel West Plan', 'BHP', 'BHP Billiton', []],
      ['94820', 'MT_PATRICK', 'MT', 'Patrick', 'Patrick Terminals', ['grp-aag']],
      ['94821', 'VISY_IND', 'Visy', 'Industries', 'Visy Industries', ['grp-aag']],
    ];
    for (let i = 1; i <= 26; i++) {
      extras.push([String(94830 + i), `AAG_PLAN_${String(i).padStart(2, '0')}`, `Plan ${i}`, `Member ${String.fromCharCode(64 + ((i - 1) % 26) + 1)}`, `Employer Plan ${i} Pty Ltd`, ['grp-aag']]);
    }
    extras.forEach(([id, username, givenName, familyName, organisation, groups]) => {
      fresh.stakeholders.push({
        id, historicalId: '', oldId: '', username, title: '', givenName, familyName,
        organisation, position: 'Plan Contact', personType: 'Consultee', statutory: false, status: 'Active',
        email: `${username.toLowerCase()}@example.com.au`, phone: '', mobile: '', notify: true,
        address1: 'Level 1, 800 Bourke St', address2: '', address3: '', town: 'Melbourne', postcode: '3008',
        country: 'Australia', language: 'English', timezone: 'Australia/Melbourne', addressType: 'Work',
        preferredContact: 'Email', emailFormat: 'HTML', emailFrequency: 'Immediately', noCommentEmails: false,
        groups, subjects: [], agentId: '', notes: '', created: '2025-07-02', modified: '2026-12-10', comments: [],
      });
    });
    return fresh;
  }

  function save(data) {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }

  const data = load();

  window.KSStakeholders = {
    COLUMNS,
    METADATA_FORMS,
    get: () => data,
    save: () => save(data),
    reset: () => {
      const fresh = structuredClone(SEED);
      data.groups = fresh.groups;
      data.subjects = fresh.subjects;
      data.views = fresh.views;
      data.stakeholders = fresh.stakeholders;
      save(data);
    },
    fullName: (s) => [s.title, s.givenName, s.familyName].filter(Boolean).join(' '),
    groupById: (id) => data.groups.find((g) => g.id === id),
    subjectById: (id) => data.subjects.find((t) => t.id === id),
    stakeholderById: (id) => data.stakeholders.find((s) => s.id === id),
    nextId: () => {
      const nums = data.stakeholders.map((s) => parseInt(String(s.id).replace(/\D/g, ''), 10) || 1000);
      return 'STK-' + (Math.max(1000, ...nums) + 1);
    },
  };
})();

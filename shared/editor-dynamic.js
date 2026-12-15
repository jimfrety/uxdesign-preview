/* Keystone dynamic content in the editor: data fields, conditions and data views (with their charts).
   Built for volume: 350+ data fields across 15 forms and 200+ data views with charts and snapshots.
   The Insert dynamic content window follows the live Keystone one (field type, search, form list, snapshot, stakeholder,
   charts, insert as table / chart / both) but adds a virtual list, form filters, keyboard use, a value-aware condition
   builder and a "what is already in this document" panel. Sample data only. */
(function (g) {
  'use strict';
  const KS = g.KS, { esc, icon, chip } = KS;

  /* ---------- small helpers ---------- */
  const hash = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const rng = (seed) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hl = (text, toks) => {
    if (!toks || !toks.length) return esc(text);
    const rx = new RegExp('(' + toks.map(re).join('|') + ')', 'ig');
    return String(text).split(rx).map((p, i) => (i % 2 ? `<mark class="bg-transparent font-bold text-light-primary">${esc(p)}</mark>` : esc(p))).join('');
  };

  /* ====================================================================== */
  /* Data fields                                                              */
  /* ====================================================================== */
  const TYPE_LABEL = { TEXT: 'Text', NUMBER: 'Number', DATE: 'Date', RADIO: 'Single choice', CHECK: 'Multiple choice' };
  const COMP = {
    is: 'equals', notis: 'does not equal', has: 'has', not: 'does not have', contains: 'contains', notcontains: 'does not contain', starts: 'starts with',
    gt: 'is greater than', gte: 'is greater than or equal to', lt: 'is less than', lte: 'is less than or equal to', answered: 'is answered', notanswered: 'is not answered',
  };
  const COMP_HAS = { has: 'has any of', not: 'has none of' };
  const NO_VALUE = new Set(['answered', 'notanswered']);
  const compsFor = (type, current) => {
    const list = type === 'RADIO' ? ['is', 'notis', 'answered', 'notanswered']
      : type === 'CHECK' ? ['has', 'not', 'is', 'notis', 'answered', 'notanswered']
        : type === 'NUMBER' || type === 'DATE' ? ['is', 'notis', 'gt', 'gte', 'lt', 'lte', 'answered', 'notanswered']
          : ['is', 'notis', 'contains', 'notcontains', 'starts', 'answered', 'notanswered'];
    if (current && !list.includes(current)) list.unshift(current);
    return list;
  };
  const compLabel = (k, type) => ((k === 'has' || k === 'not') && (type === 'CHECK') ? COMP_HAS[k] : COMP[k]);

  const toNum = (s) => { const n = parseFloat(String(s).replace(/[^0-9.\-]/g, '')); return Number.isNaN(n) ? null : n; };
  const toDate = (s) => { const t = Date.parse(s); return Number.isNaN(t) ? null : t; };
  /* Does the value a field has satisfy a condition? Several values are separated by | */
  function evalCmp(have, comp, val) {
    have = String(have == null ? '' : have); val = String(val == null ? '' : val);
    const h = have.toLowerCase(), vs = val.split('|').map((x) => x.trim().toLowerCase()).filter(Boolean), v0 = vs[0] || '';
    switch (comp) {
      case 'answered': return h.trim() !== '';
      case 'notanswered': return h.trim() === '';
      case 'is': return h === v0;
      case 'notis': return h !== v0;
      case 'has': return vs.some((v) => h.includes(v));
      case 'not': return !vs.some((v) => h.includes(v));
      case 'contains': return h.includes(v0);
      case 'notcontains': return !h.includes(v0);
      case 'starts': return h.startsWith(v0);
      default: {
        const a = toNum(have), b = toNum(val), da = toDate(have), db = toDate(val);
        const x = a != null && b != null ? [a, b] : da != null && db != null ? [da, db] : null; if (!x) return false;
        return comp === 'gt' ? x[0] > x[1] : comp === 'gte' ? x[0] >= x[1] : comp === 'lt' ? x[0] < x[1] : x[0] <= x[1];
      }
    }
  }

  /* Field generators: value for variant i (0 balanced, 1 conservative) */
  const P = (a, b, dp = 2) => (r) => (a + r() * (b - a)).toFixed(dp) + '%';
  const PA = (a, b, dp = 2) => (r) => (a + r() * (b - a)).toFixed(dp) + '% pa';
  const MN = (a, b) => (r) => '$' + Math.round(a + r() * (b - a)).toLocaleString('en-AU');
  const N = (a, b, dp = 2) => (r) => (a + r() * (b - a)).toFixed(dp);
  const D = () => (r) => `${1 + Math.floor(r() * 28)} ${MONTHS[Math.floor(r() * 12)]} ${2024 + Math.floor(r() * 3)}`;
  const C = (arr) => (r) => pick(arr, r);
  const YN = ['Yes', 'No'];

  function buildFields() {
    const out = [], seen = new Set(); let q = 4001;
    const add = (form, name, type, gen, answers) => {
      let id = slug(form).slice(0, 8) + '_' + slug(name), n = 2; const base = id; while (seen.has(id)) id = base + '_' + n++; seen.add(id);
      const v = {}; ['bal', 'con'].forEach((vid, i) => { const r = rng(hash(id + vid)); v[vid] = Array.isArray(gen) ? gen[i] : gen(r, i); });
      out.push({ id, name, form, src: form, type, answers, qid: 'Q-' + q++, v });
    };
    const T = 'TEXT', NU = 'NUMBER', DT = 'DATE', RA = 'RADIO', CK = 'CHECK';

    const meta = 'Consultee metadata';
    [['Investment Short Name', ['Balanced Fund', 'Conservative Fund']], ['Legal Entity', ['MyOrg Investments Pty Ltd', 'MyOrg Investments Pty Ltd']], ['ABN', ['12 345 678 901', '12 345 678 901']], ['AFSL Number', ['234567', '234567']],
      ['Responsible Entity', ['MyOrg Funds Management Ltd', 'MyOrg Funds Management Ltd']], ['Investment Manager', ['MyOrg Asset Management', 'MyOrg Asset Management']], ['Trustee', ['MyOrg Trustee Services', 'MyOrg Trustee Services']],
      ['Custodian', ['Northern Custody Ltd', 'Northern Custody Ltd']], ['Administrator', ['Harbour Fund Services', 'Harbour Fund Services']], ['Auditor', ['Clarke & Partners', 'Clarke & Partners']], ['Registry', ['Unity Registry Services', 'Unity Registry Services']],
    ].forEach(([n, v]) => add(meta, n, T, v));

    const fd = 'Fund data';
    add(fd, 'ARSN', T, ['112 233 445', '112 233 446']); add(fd, 'ISIN', T, ['AU60MOA00011', 'AU60MOA00029']); add(fd, 'Fund Currency', T, ['AUD', 'AUD']); add(fd, 'Domicile', T, ['Australia', 'Australia']);
    add(fd, 'Unit Price Frequency', RA, C(['Daily', 'Weekly']), ['Daily', 'Weekly', 'Monthly']);
    add(fd, 'Minimum Initial Investment', NU, MN(1000, 25000)); add(fd, 'Minimum Additional Investment', NU, MN(100, 2500)); add(fd, 'Minimum Withdrawal', NU, MN(250, 1000)); add(fd, 'Minimum Balance', NU, MN(1000, 5000));
    add(fd, 'Suggested Minimum Timeframe', RA, ['5 years', '3 years'], ['3 years', '5 years', '7 years', '10 years']);
    add(fd, 'Risk Band', RA, ['6', '4'], ['1', '2', '3', '4', '5', '6', '7']);
    add(fd, 'Risk Label', RA, ['High', 'Medium'], ['Very low', 'Low', 'Low to medium', 'Medium', 'Medium to high', 'High', 'Very high']);
    add(fd, 'Benchmark Name', T, ['MyOrg Balanced Composite', 'MyOrg Conservative Composite']); add(fd, 'Fund Status', RA, ['Open', 'Open'], ['Open', 'Closed to new investors', 'Closed']);
    add(fd, 'Fund Type', RA, ['Multi-asset', 'Multi-asset'], ['Single sector', 'Multi-asset', 'Index', 'Active']);
    add(fd, 'Unit Pricing Time', T, ['5:00 pm', '5:00 pm']); add(fd, 'Applications Cut-off Time', T, ['2:00 pm', '2:00 pm']); add(fd, 'Withdrawal Processing Days', NU, N(2, 5, 0));
    add(fd, 'Number of Holdings', NU, N(40, 320, 0)); add(fd, 'Portfolio Turnover', NU, P(8, 55, 1)); add(fd, 'Fund Manager Name', T, ['Priya Nair', 'Marcus Tan']);
    add(fd, 'Distribution Reinvestment Available', RA, ['Yes', 'Yes'], YN); add(fd, 'Last Reviewed Date', DT, D());
    add(fd, 'Investment Objective Summary', T, ['Grow capital above inflation over 5 years', 'Preserve capital with modest growth']);

    const fe = 'Fees';
    ['Management fee (net of GST)', 'Performance fee', 'Indirect cost ratio', 'Transaction costs', 'Total fees and costs', 'Buy spread', 'Sell spread', 'Switching fee', 'Withdrawal fee', 'Advice fee', 'Adviser service fee (maximum)',
      'Contribution fee', 'Exit fee', 'Expense recovery', 'Administration fee', 'Investment management fee', 'Borrowing costs', 'Net transaction costs'].forEach((n) => add(fe, n, NU, P(0, n === 'Total fees and costs' ? 2.4 : 1.2)));
    ['Management costs', 'Performance fee', 'Transaction costs', 'Total cost of product'].forEach((n) => ['$25,000', '$50,000', '$100,000'].forEach((amt) => add(fe, `${n} on ${amt}`, NU, MN(amt === '$25,000' ? 40 : amt === '$50,000' ? 90 : 190, amt === '$25,000' ? 260 : amt === '$50,000' ? 520 : 1100))));
    add(fe, 'Fee Review Date', DT, D()); add(fe, 'Performance Fee Hurdle', T, ['Benchmark plus 1.0% pa', 'Benchmark plus 0.5% pa']); add(fe, 'Fees Can Change', RA, ['Yes', 'Yes'], YN);

    const pf = 'Performance';
    ['1 month', '3 months', '6 months', '1 year', '3 years pa', '5 years pa', '7 years pa', '10 years pa', 'Since inception pa'].forEach((p) => ['Fund return', 'Benchmark return', 'Excess return'].forEach((m) => add(pf, `${m} ${p}`, NU, m === 'Excess return' ? P(-1.5, 2.4) : P(-2, 12))));
    add(pf, 'Performance Date', DT, D()); add(pf, 'Best Quarter Return', NU, P(4, 11)); add(pf, 'Worst Quarter Return', NU, P(-9, -2)); add(pf, 'Best Year Return', NU, P(10, 22)); add(pf, 'Worst Year Return', NU, P(-14, -3));
    add(pf, 'Negative Years in Last 10', NU, N(0, 3, 0)); add(pf, 'Performance Is Net of Fees', RA, ['Yes', 'Yes'], YN);

    const aa = 'Asset allocation';
    ['Australian equities', 'International equities', 'Emerging markets', 'Listed property', 'Infrastructure', 'Private markets', 'Australian fixed interest', 'International fixed interest', 'Credit', 'Alternatives', 'Commodities', 'Cash']
      .forEach((a) => ['Target', 'Minimum', 'Maximum', 'Actual'].forEach((m) => add(aa, `${a} ${m.toLowerCase()}`, NU, P(m === 'Minimum' ? 0 : m === 'Maximum' ? 20 : 2, m === 'Minimum' ? 8 : m === 'Maximum' ? 60 : 30, 1))));

    const th = 'Top holdings';
    ['MyOrg Australian Shares', 'Global Index Fund', 'Harbour Infrastructure Trust', 'Southern Cross Property', 'Treasury Bond 2031', 'Corporate Credit Pool', 'Pacific Growth Fund', 'Cash Management Trust', 'Emerging Markets Fund', 'Green Bond Portfolio']
      .forEach((h, i) => { add(th, `Holding ${i + 1} name`, T, [h, h]); add(th, `Holding ${i + 1} weight`, NU, P(1.5, 12, 1)); });
    add(th, 'Top 10 holdings total', NU, P(35, 62, 1));

    const rg = 'Regional exposure';
    ['Australia', 'New Zealand', 'North America', 'Europe', 'United Kingdom', 'Japan', 'Asia ex Japan', 'Emerging markets', 'Other'].forEach((x) => { add(rg, `${x} target`, NU, P(1, 40, 1)); add(rg, `${x} actual`, NU, P(1, 40, 1)); });

    const sc = 'Sector exposure';
    ['Financials', 'Materials', 'Health care', 'Industrials', 'Technology', 'Consumer', 'Energy', 'Utilities', 'Property', 'Communications', 'Government'].forEach((x) => add(sc, `${x} weight`, NU, P(1, 24, 1)));

    const rk = 'Risk and rating';
    ['Lonsec', 'Zenith', 'Morningstar', 'SQM Research', 'Mercer'].forEach((a) => { add(rk, `${a} rating`, RA, C(['Highly Recommended', 'Recommended', 'Recommended']), ['Highly Recommended', 'Recommended', 'Approved', 'Not rated']); add(rk, `${a} review date`, DT, D()); });
    ['Volatility (3 years)', 'Sharpe ratio (3 years)', 'Information ratio', 'Tracking error', 'Beta', 'Maximum drawdown', 'Alpha', 'Downside capture', 'Upside capture'].forEach((n) => add(rk, n, NU, N(0.2, 14)));
    add(rk, 'Negative Return Frequency', T, ['3 to 4 years in every 20', '1 to 2 years in every 20']);

    const di = 'Distributions';
    ['March', 'June', 'September', 'December'].forEach((m) => { add(di, `${m} distribution (cents per unit)`, NU, N(0.4, 3.4)); add(di, `${m} ex-distribution date`, DT, D()); add(di, `${m} payment date`, DT, D()); add(di, `${m} distribution yield`, NU, P(0.2, 1.6)); });
    ['Last 12 months distribution total', 'Franking credit percentage', 'Foreign income percentage', 'Tax deferred percentage', 'Capital gains percentage', 'Distribution reinvestment price'].forEach((n) => add(di, n, NU, n.includes('percentage') ? P(0, 40, 1) : N(0.5, 9)));
    add(di, 'Distribution Method', RA, ['Cash or reinvest', 'Cash or reinvest'], ['Cash', 'Reinvest', 'Cash or reinvest']);

    const pl = 'Platform availability';
    ['HUB24', 'Netwealth', 'Macquarie Wrap', 'BT Panorama', 'Praemium', 'Asgard', 'Colonial FirstWrap', 'Mason Stevens', 'Powerwrap', 'Expand', 'Diversa', 'OneVue', 'Navigator', 'North', 'Generation Life', 'CFS Edge', 'AMP Wealth', 'Avanteos']
      .forEach((x) => add(pl, `${x} availability`, RA, C(['Yes', 'Yes', 'No']), YN));
    add(pl, 'Platform APIR Code', T, ['MOA0001AU', 'MOA0002AU']); add(pl, 'Platform Minimum Investment', NU, MN(500, 5000));

    const tx = 'Tax and reporting';
    [['Tax Reporting Method', RA, ['AMIT', 'AMIT'], ['AMIT', 'Non-AMIT', 'Trust']], ['AMIT Cost Base Adjustment', NU, N(0.01, 0.3, 4)], ['CRS Reporting Required', RA, ['Yes', 'Yes'], YN], ['FATCA Status', T, ['Participating FFI', 'Participating FFI']],
      ['Withholding Tax Rate', NU, P(10, 30, 0)], ['Tax Statement Date', DT, D()], ['Annual Tax Statement Available', RA, ['Yes', 'Yes'], YN], ['Foreign Income Tax Offset', NU, N(0.01, 0.4, 4)], ['Capital Gains Discount Applied', RA, ['Yes', 'Yes'], YN],
      ['Tax File Number Required', RA, ['Yes', 'Yes'], YN], ['Tax Residency Declaration Required', RA, ['Yes', 'Yes'], YN], ['Unit Holder Tax Statement Format', T, ['PDF', 'PDF']], ['Tax Year End', T, ['30 June', '30 June']],
      ['Tax Component Statement Date', DT, D()], ['Non-resident Withholding Applied', RA, ['No', 'No'], YN], ['Fund Payment Notice Date', DT, D()], ['Tax Law Reference', T, ['Division 276 ITAA 1997', 'Division 276 ITAA 1997']],
      ['Tax Offsets Passed Through', RA, ['Yes', 'Yes'], YN], ['Tax Losses Carried Forward', NU, MN(0, 40000)], ['Tax Deferred Income', NU, MN(0, 9000)]].forEach(([n, t, g, a]) => add(tx, n, t, g, a));

    const es = 'ESG and sustainability';
    add(es, 'ESG Exclusions', CK, ['Tobacco, Controversial weapons, Thermal coal', 'Tobacco, Controversial weapons'], ['Tobacco', 'Controversial weapons', 'Thermal coal', 'Gambling', 'Fossil fuel extraction', 'Adult entertainment']);
    add(es, 'ESG Integration Approach', RA, ['Integrated', 'Integrated'], ['None', 'Integrated', 'Screened', 'Thematic']);
    ['Carbon intensity (tCO2e per $m)', 'Weighted average ESG score', 'Water use intensity', 'Board gender diversity', 'Renewable energy exposure', 'Fossil fuel exposure', 'Green bond exposure', 'Controversy exposure', 'Engagement meetings this year',
      'Proxy votes cast', 'Votes against management', 'Stewardship report coverage', 'Modern slavery statement coverage', 'Climate transition alignment', 'Net zero target year'].forEach((n) => add(es, n, NU, N(1, 400, 1)));
    add(es, 'Stewardship Code Signatory', RA, ['Yes', 'Yes'], YN); add(es, 'Sustainability Report Date', DT, D()); add(es, 'Responsible Investment Policy Version', T, ['3.1', '3.1']); add(es, 'ESG Labelling', RA, ['None', 'None'], ['None', 'Sustainability-focused', 'Ethical']);

    const rd = 'Regulatory and disclosure';
    ['Product Disclosure Statement Issue Date', 'Target Market Determination Date', 'Significant Event Notice Date', 'Fee Update Notice Date', 'Annual Report Date', 'Continuous Disclosure Date', 'Financial Services Guide Date', 'Compliance Plan Date', 'ASIC Relief Date', 'Last Complaints Review Date']
      .forEach((n) => add(rd, n, DT, D()));
    [['Product Disclosure Statement Version', '14.2'], ['Target Market Determination Version', '3.0'], ['Complaints Contact Email', 'complaints@myorg.example'], ['Privacy Contact Email', 'privacy@myorg.example'], ['Complaints Phone', '1300 555 010'],
      ['AFCA Membership Number', '12345'], ['Compliance Committee Chair', 'Dr Helen Wu'], ['Product Issuer', 'MyOrg Funds Management Ltd'], ['Dispute Resolution Body', 'Australian Financial Complaints Authority'], ['Regulatory Guide Reference', 'RG 97']]
      .forEach(([n, v]) => add(rd, n, T, [v, v]));
    add(rd, 'Design and Distribution Obligations Apply', RA, ['Yes', 'Yes'], YN); add(rd, 'Wholesale Only', RA, ['No', 'No'], YN); add(rd, 'Cooling-off Period Applies', RA, ['No', 'No'], YN);
    add(rd, 'Target Market Class', CK, ['Retail, Wholesale', 'Retail'], ['Retail', 'Wholesale', 'Self-managed super', 'Institutional']);
    add(rd, 'Distribution Channels', CK, ['Advised, Platform, Direct', 'Advised, Platform'], ['Advised', 'Platform', 'Direct', 'Employer plan']);
    add(rd, 'Product Disclosure Statement Issuer Statement', T, ['This PDS is issued by MyOrg Funds Management Ltd.', 'This PDS is issued by MyOrg Funds Management Ltd.']);

    const ct = 'Contact details';
    [['Client Services Phone', '1800 555 123'], ['Client Services Email', 'clients@myorg.example'], ['Adviser Services Phone', '1800 555 456'], ['Postal Address Line 1', 'GPO Box 1234'], ['Postal Address City', 'Sydney NSW 2001'],
      ['Registered Office Line 1', 'Level 12, 100 Harbour Street'], ['Registered Office City', 'Sydney NSW 2000'], ['Website Address', 'www.myorg.example'], ['Investor Portal Address', 'invest.myorg.example'], ['Business Hours', '8:30 am to 6:00 pm AEST'],
      ['After Hours Phone', '1800 555 789'], ['Fax Number', '02 5550 1000'], ['Social Media Handle', '@myorg'], ['Email for Applications', 'applications@myorg.example'], ['Email for Withdrawals', 'withdrawals@myorg.example']]
      .forEach(([n, v]) => add(ct, n, T, [v, v]));
    return out;
  }

  /* Existing fields in the editor keep their values; they only gain a form and a type. */
  const EXISTING = { invname: ['TEXT'], apir: ['TEXT'], inception: ['DATE'], size: ['NUMBER'], mfee: ['NUMBER'], spread: ['TEXT'], estfee: ['TEXT'], distfreq: ['RADIO', ['Monthly', 'Quarterly', 'Half-yearly', 'Annually']] };
  function extendFields(fields) {
    let q = 3001;
    fields.forEach((f) => { const e = EXISTING[f.id]; f.form = f.form || f.src; f.type = f.type || (e ? e[0] : 'TEXT'); if (e && e[1]) f.answers = e[1]; f.qid = f.qid || 'Q-' + q++; });
    const have = new Set(fields.map((f) => f.id));
    buildFields().forEach((f) => { if (!have.has(f.id)) fields.push(f); });
    return fields;
  }

  /* ====================================================================== */
  /* Data views, snapshots, stakeholders and charts                           */
  /* ====================================================================== */
  const PALETTE = ['#3560C1', '#00A3A1', '#F59E0B', '#9C33F7', '#E4572E', '#5B9A3C', '#7C8DB5'];
  const CHART_LABEL = { column: 'Column chart', bar: 'Bar chart', line: 'Line chart', stacked: 'Stacked column chart', donut: 'Donut chart' };
  const CHART_ICON = { column: 'bar_chart', bar: 'align_horizontal_left', line: 'show_chart', stacked: 'stacked_bar_chart', donut: 'donut_large' };
  const SHAPES = {
    period: { rows: ['Fund', 'Benchmark', 'Excess return'], cols: ['1 month', '3 months', '6 months', '1 year', '3 years pa', '5 years pa'], unit: '%', range: [-2, 11], charts: ['column', 'line'] },
    calendar: { rows: ['Fund', 'Benchmark'], cols: ['2021', '2022', '2023', '2024', '2025', '2026 YTD'], unit: '%', range: [-9, 15], charts: ['column', 'line'] },
    alloc: { rows: ['Australian equities', 'International equities', 'Property', 'Infrastructure', 'Fixed interest', 'Cash'], cols: ['Target', 'Minimum', 'Maximum', 'Actual'], unit: '%', range: [3, 32], orient: 'rows', chartCols: [3, 0], norm: [0, 3], charts: ['donut', 'bar'] },
    fees: { rows: ['Management costs', 'Performance fee', 'Transaction costs', 'Total cost'], cols: ['$25,000', '$50,000', '$100,000'], unit: '$', range: [30, 1200], orient: 'rows', charts: ['bar', 'column'] },
    holdings: { rows: ['Australian Shares', 'Global Index Fund', 'Infrastructure Trust', 'Property Trust', 'Treasury Bond 2031', 'Credit Pool', 'Pacific Growth', 'Cash Trust'], cols: ['Weight', 'Market value ($m)', 'Change in month'], units: ['%', 'n', '%'], range: [1, 14], orient: 'rows', chartCols: [0], charts: ['bar', 'donut'] },
    dist: { rows: ['March', 'June', 'September', 'December'], cols: ['Cents per unit', 'Yield'], units: ['n', '%'], range: [0.4, 3.2], orient: 'rows', chartCols: [0], charts: ['column', 'line'] },
    risk: { rows: ['Fund', 'Benchmark', 'Peer median'], cols: ['1 year', '3 years', '5 years', '10 years'], unit: '%', range: [2, 14], charts: ['column', 'line'] },
    region: { rows: ['Australia', 'North America', 'Europe', 'Asia', 'Emerging markets', 'Other'], cols: ['Target', 'Actual'], unit: '%', range: [2, 38], orient: 'rows', norm: [0, 1], charts: ['donut', 'bar', 'column'] },
    platform: { rows: ['HUB24', 'Netwealth', 'Macquarie Wrap', 'BT Panorama', 'Praemium'], cols: ['Inflows ($m)', 'Outflows ($m)', 'Net ($m)'], unit: 'n', range: [2, 90], orient: 'rows', chartCols: [0, 1], charts: ['column', 'bar'] },
    client: { rows: ['Opening balance', 'Contributions', 'Withdrawals', 'Investment earnings', 'Closing balance'], cols: ['Q1', 'Q2', 'Q3', 'Q4'], unit: '$', range: [900, 48000], charts: ['column', 'line', 'stacked'] },
    esg: { rows: ['Fund', 'Benchmark'], cols: ['Carbon intensity', 'ESG score', 'Renewable share', 'Fossil share'], unit: 'n', range: [4, 160], charts: ['column', 'bar'] },
    reg: { rows: ['Opened', 'Resolved', 'Escalated'], cols: ['Q1', 'Q2', 'Q3', 'Q4'], unit: 'n', range: [1, 40], charts: ['column', 'line', 'stacked'] },
  };
  const WORKBOOKS = [
    ['Fund performance', 'Returns by period|period,Calendar year returns|calendar,Excess return vs benchmark|period,Rolling returns|calendar,Peer group comparison|period,Quartile ranking|calendar,Risk-adjusted returns|risk,Since inception|period', 4],
    ['Asset allocation', 'Strategic allocation|alloc,Actual allocation|alloc,Allocation drift|alloc,Currency exposure|alloc,Growth vs defensive|alloc,Allocation history|alloc', 4],
    ['Fees and costs', 'Fee summary|fees,Cost of product|fees,Fee comparison|fees,Fees vs peers|fees,Example fees|fees,Fee history|fees', 4],
    ['Holdings', 'Top 10 holdings|holdings,Top holdings by sector|holdings,New holdings|holdings,Exited holdings|holdings,Largest movers|holdings', 4],
    ['Distributions', 'Distribution history|dist,Quarterly distribution|dist,Yield and growth|dist,Franking credits|dist,Distribution components|dist', 4],
    ['Risk analytics', 'Volatility|risk,Maximum drawdown|risk,Sharpe ratio|risk,Tracking error|risk,Downside capture|risk,Beta|risk', 3],
    ['Regional and sector', 'Regional exposure|region,Sector exposure|region,Country exposure|region,Currency hedging|region', 4],
    ['Platform reporting', 'Platform availability|platform,Platform flows|platform,Platform fees|platform', 3],
    ['Client reporting', 'Statement summary|client,Balance history|client,Contributions and withdrawals|client,Earnings summary|client', 4],
    ['ESG metrics', 'Carbon intensity|esg,ESG score|esg,Exclusions screen|esg,Engagement activity|esg', 3],
    ['Regulatory returns', 'Product dashboard|reg,Complaints summary|reg,Breach register|reg,Incident reporting|reg', 3],
  ];
  const SCOPES = ['Balanced', 'Conservative', 'Growth', 'High growth'];
  const SNAPS = [
    { key: 'live', label: 'Live', sub: 'Current data, resolves at publish', major: 'live' },
    { key: '3.2', label: 'v3.2', sub: '30 Nov 2026', major: '3' }, { key: '3.1', label: 'v3.1', sub: '31 Oct 2026', major: '3' }, { key: '3.0', label: 'v3.0', sub: '30 Sep 2026', major: '3' },
    { key: '2.4', label: 'v2.4', sub: '31 Aug 2026', major: '2' }, { key: '2.3', label: 'v2.3', sub: '31 Jul 2026', major: '2' }, { key: '2.2', label: 'v2.2', sub: '30 Jun 2026', major: '2' },
  ];
  const snapBy = (k) => SNAPS.find((s) => s.key === k) || SNAPS[0];

  function buildViews() {
    const out = []; let n = 1001;
    WORKBOOKS.forEach(([wb, topics, nScopes]) => topics.split(',').forEach((t) => {
      const [topic, shape] = t.split('|');
      SCOPES.slice(0, nScopes).forEach((scope) => {
        const id = 'dv' + n++, hh = hash(id), sh = SHAPES[shape];
        const k = hh % 7 === 0 ? 0 : 1 + (hh % sh.charts.length);
        const charts = sh.charts.slice(0, k).map((type, i) => ({ id: `${id}-c${i + 1}`, type, name: `${topic}, ${scope.toLowerCase()} (${CHART_LABEL[type].toLowerCase()})` }));
        const day = 1 + (hh % 28), dec = (hh >> 3) % 3 === 0;
        out.push({ id, name: `${topic}: ${scope}`, workbook: wb, shape, charts, refreshed: `${day} ${dec ? 'December' : 'November'} 2026`, ts: (dec ? 20261200 : 20261100) + day });
      });
    }));
    return out;
  }
  const VIEWS = buildViews();
  const viewBy = (id) => VIEWS.find((v) => v.id === id);

  const FIRST = ['Aroha', 'Ben', 'Chloe', 'Dev', 'Elena', 'Farid', 'Grace', 'Hiro', 'Isla', 'Jonas', 'Kavya', 'Liam', 'Mei', 'Noah', 'Olivia', 'Pita', 'Quinn', 'Rosa', 'Sam', 'Tariq', 'Uma', 'Vikram', 'Wen', 'Yasmin', 'Zane'];
  const LAST = ['Anderson', 'Brown', 'Chen', 'Dawson', 'Evans', 'Fitzgerald', 'Gupta', 'Hughes', 'Ito', 'Jones', 'Khan', 'Lee', 'Murray', 'Nguyen', 'O\u2019Brien', 'Patel', 'Quinn', 'Reid', 'Singh', 'Taylor', 'Walker', 'Young'];
  const WHO = Array.from({ length: 138 }, (_, i) => ({ id: 5001 + i, name: `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length]}` }));
  const whoName = (id) => (+id ? (WHO.find((w) => w.id === +id) || { name: 'Unknown' }).name : 'Default (everyone)');

  const dataCache = {};
  function viewData(v, snapKey) {
    const k = v.id + '|' + snapKey; if (dataCache[k]) return dataCache[k];
    const sh = SHAPES[v.shape], r = rng(hash(k)), [lo, hi] = sh.range;
    const m = sh.rows.map((_, ri) => sh.cols.map((_, ci) => { const base = lo + (hi - lo) * (0.15 + 0.7 * r()); return base + ri * (hi - lo) * 0.02 - ci * (hi - lo) * 0.01; }));
    (sh.norm || []).forEach((ci) => { const t = m.reduce((a, row) => a + row[ci], 0); m.forEach((row) => { row[ci] = row[ci] / t * 100; }); });
    return (dataCache[k] = m.map((row) => row.map((x) => Math.round(x * 100) / 100)));
  }
  const unitOf = (sh, ci) => (sh.units ? sh.units[ci] : sh.unit);
  const fmtVal = (x, u) => (u === '$' ? '$' + Math.round(x).toLocaleString('en-AU') : u === '%' ? x.toFixed(1) + '%' : x.toFixed(x < 10 ? 2 : 1));
  function tableHtml(v, snapKey) {
    const sh = SHAPES[v.shape], d = viewData(v, snapKey);
    return `<table style="margin:0"><tbody><tr><th></th>${sh.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${sh.rows.map((r, i) => `<tr><td>${esc(r)}</td>${d[i].map((x, j) => `<td>${fmtVal(x, unitOf(sh, j))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  const nice = (lo, hi) => { const span = hi - lo || 1, p = Math.pow(10, Math.floor(Math.log10(span / 4))), m = span / 4 / p, step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; return { a: Math.floor(lo / step) * step, b: Math.ceil(hi / step) * step, step }; };
  const trunc = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '\u2026' : String(s));
  function chartSvg(type, cats, series, unit, label) {
    const W = 480, H = 250, col = (i) => PALETTE[i % PALETTE.length], f = (x) => fmtVal(x, unit);
    let b = '';
    if (type === 'donut') {
      const vals = series[0].values, tot = vals.reduce((a, x) => a + Math.max(0, x), 0) || 1, R = 64, C = 2 * Math.PI * R; let acc = 0;
      b += vals.map((x, i) => { const d = Math.max(0, x) / tot * C, s = `<circle cx="125" cy="125" r="${R}" fill="none" stroke="${col(i)}" stroke-width="36" stroke-dasharray="${d.toFixed(2)} ${(C - d).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 125 125)"/>`; acc += d; return s; }).join('');
      b += `<text x="125" y="122" text-anchor="middle" font-size="11" fill="#5B6472">${esc(trunc(series[0].name, 14))}</text><text x="125" y="138" text-anchor="middle" font-size="13" font-weight="700" fill="#1F2933">${f(tot)}</text>`;
      b += cats.map((c, i) => `<rect x="236" y="${28 + i * 24}" width="10" height="10" rx="2" fill="${col(i)}"/><text x="252" y="${37 + i * 24}" font-size="11" fill="#1F2933">${esc(trunc(c, 22))}</text><text x="470" y="${37 + i * 24}" font-size="11" text-anchor="end" fill="#5B6472">${(Math.max(0, vals[i]) / tot * 100).toFixed(0)}%</text>`).join('');
    } else if (type === 'bar') {
      const L = 118, R2 = 14, T = 12, B = series.length > 1 ? 52 : 34, vals = series.flatMap((s) => s.values), { a, b: hi, step } = nice(Math.min(0, ...vals), Math.max(0, ...vals));
      const sx = (v) => L + (v - a) / (hi - a) * (W - L - R2), gh = (H - T - B) / cats.length, bh = Math.min(22, gh * 0.72 / series.length);
      for (let v = a; v <= hi + 1e-9; v += step) b += `<line x1="${sx(v)}" y1="${T}" x2="${sx(v)}" y2="${H - B}" stroke="#E3E6EB"/><text x="${sx(v)}" y="${H - B + 13}" font-size="10" text-anchor="middle" fill="#5B6472">${f(v)}</text>`;
      cats.forEach((c, i) => { const y0 = T + gh * i + gh / 2 - bh * series.length / 2; b += `<text x="${L - 6}" y="${T + gh * i + gh / 2 + 3}" font-size="10" text-anchor="end" fill="#1F2933">${esc(trunc(c, 18))}</text>`; series.forEach((s, j) => { b += `<rect x="${sx(Math.min(0, s.values[i]))}" y="${y0 + j * bh}" width="${Math.max(1, Math.abs(sx(s.values[i]) - sx(0)))}" height="${bh - 2}" rx="2" fill="${col(j)}"/>`; }); });
    } else {
      const L = 46, R2 = 12, T = 14, B = series.length > 1 ? 56 : 40, stacked = type === 'stacked';
      const totals = cats.map((_, i) => series.reduce((s, x) => s + Math.max(0, x.values[i]), 0)), vals = series.flatMap((s) => s.values);
      const { a, b: hi, step } = stacked ? nice(0, Math.max(...totals)) : nice(Math.min(0, ...vals), Math.max(0, ...vals));
      const sy = (v) => H - B - (v - a) / (hi - a) * (H - B - T), gw = (W - L - R2) / cats.length, cx = (i) => L + gw * i + gw / 2;
      for (let v = a; v <= hi + 1e-9; v += step) b += `<line x1="${L}" y1="${sy(v)}" x2="${W - R2}" y2="${sy(v)}" stroke="#E3E6EB"/><text x="${L - 6}" y="${sy(v) + 3}" font-size="10" text-anchor="end" fill="#5B6472">${f(v)}</text>`;
      cats.forEach((c, i) => { b += `<text x="${cx(i)}" y="${H - B + 14}" font-size="10" text-anchor="middle" fill="#1F2933">${esc(trunc(c, 11))}</text>`; });
      if (type === 'line') {
        series.forEach((s, j) => { b += `<polyline fill="none" stroke="${col(j)}" stroke-width="2.2" points="${s.values.map((x, i) => `${cx(i)},${sy(x)}`).join(' ')}"/>` + s.values.map((x, i) => `<circle cx="${cx(i)}" cy="${sy(x)}" r="3" fill="${col(j)}"/>`).join(''); });
      } else if (stacked) {
        const bw = Math.min(42, gw * 0.6); cats.forEach((_, i) => { let acc = 0; series.forEach((s, j) => { const v = Math.max(0, s.values[i]); b += `<rect x="${cx(i) - bw / 2}" y="${sy(acc + v)}" width="${bw}" height="${Math.max(0, sy(acc) - sy(acc + v))}" fill="${col(j)}"/>`; acc += v; }); });
      } else {
        const bw = Math.min(34, gw * 0.74 / series.length); cats.forEach((_, i) => series.forEach((s, j) => { const v = s.values[i], y = Math.min(sy(v), sy(0)); b += `<rect x="${cx(i) - bw * series.length / 2 + j * bw}" y="${y}" width="${bw - 2}" height="${Math.max(1, Math.abs(sy(v) - sy(0)))}" rx="2" fill="${col(j)}"/>`; }));
      }
    }
    if (series.length > 1 && type !== 'donut') { let x = type === 'bar' ? 118 : 46; b += series.map((s, j) => { const t = `<rect x="${x}" y="${H - 16}" width="10" height="10" rx="2" fill="${col(j)}"/><text x="${x + 14}" y="${H - 7}" font-size="10" fill="#1F2933">${esc(trunc(s.name, 16))}</text>`; x += 26 + Math.min(16, s.name.length) * 5.6; return t; }).join(''); }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label || 'Chart')}" style="width:100%;height:auto;max-width:520px;display:block;font-family:inherit">${b}</svg>`;
  }
  function chartHtml(v, chart, snapKey) {
    const sh = SHAPES[v.shape], d = viewData(v, snapKey), cols = sh.chartCols ? (chart.type === 'donut' ? [sh.chartCols[0]] : sh.chartCols) : sh.cols.map((_, i) => i);
    let cats, series;
    if (sh.orient === 'rows') { cats = sh.rows; series = cols.map((ci) => ({ name: sh.cols[ci], values: sh.rows.map((_, ri) => d[ri][ci]) })); } else { cats = sh.cols; series = sh.rows.map((r, ri) => ({ name: r, values: d[ri] })); }
    return chartSvg(chart.type, cats, series, unitOf(sh, cols[0]), chart.name);
  }

  /* The data view block placed in a content item */
  function dvbInner(el) {
    const v = viewBy(el.dataset.dv); if (!v) return '<p>Data view not found.</p>';
    const snap = snapBy(el.dataset.snap), mode = el.dataset.mode, ch = v.charts.find((c) => c.id === el.dataset.chart) || v.charts[0];
    const head = `<div class="ks-dvb-head">${icon('table_chart', 16)}<span><b>Data view</b> \u00B7 ${esc(v.name)} \u00B7 ${esc(snap.label)}${+el.dataset.who ? ' \u00B7 for ' + esc(whoName(el.dataset.who)) : ''} \u00B7 ${snap.key === 'live' ? 'resolves at publish' : 'fixed on ' + esc(snap.sub)}</span></div>`;
    const tbl = mode !== 'chart' ? `<div class="ks-dvb-table">${tableHtml(v, snap.key)}</div>` : '';
    const fig = mode !== 'table' && ch ? `<figure class="ks-dvb-chart">${chartHtml(v, ch, snap.key)}<figcaption>${esc(ch.name)}</figcaption></figure>` : '';
    return head + tbl + fig;
  }
  const dvbHtml = (o) => `<div class="ks-dvb" contenteditable="false" tabindex="0" role="button" aria-label="Data view: ${esc(viewBy(o.dv).name)}" data-dv="${o.dv}" data-snap="${o.snap}" data-who="${o.who || 0}" data-mode="${o.mode}" data-chart="${o.chart || ''}">${dvbInner({ dataset: o })}</div>`;

  const CSS = `
    .ks-dvb { border:1px solid #D4DAE3; border-radius:8px; background:#fff; margin:10px 0 14px; padding:0 0 8px; cursor:pointer; user-select:none; overflow:hidden; }
    .ks-dvb.selected { border-color:#3560C1; box-shadow:0 0 0 2px #C9D8F5; }
    .ks-dvb-head { display:flex; align-items:center; gap:6px; background:#F1F4F9; color:#38455A; font-size:11px; line-height:16px; padding:5px 10px; margin-bottom:8px; }
    .ks-dvb-table, .ks-dvb-chart { padding:0 10px; margin:0 0 6px; } .ks-dvb-chart figcaption { font-size:11px; color:#5B6472; margin-top:2px; text-align:center; }
    .ks-page.resolved .ks-dvb { border:0; padding:0; cursor:default; box-shadow:none; } .ks-page.resolved .ks-dvb-head { display:none; } .ks-page.resolved .ks-dvb-table, .ks-page.resolved .ks-dvb-chart { padding:0; }
    .ks-cond.ks-inline { display:inline; background:#F6EEFD; border-left:0; margin:0; border-radius:4px; box-shadow:inset 0 -2px #C79BF3; }
    .ks-cond.ks-inline.selected { box-shadow:inset 0 0 0 2px #9C33F7; }
    .ks-cond.ks-inline > .ks-cond-head { display:inline-flex; padding:0 6px; border-radius:4px; margin-right:4px; font-size:10px; vertical-align:baseline; }
    .ks-cond.ks-inline > .ks-cond-body { display:inline; padding:0; }
    .ks-page.resolved .ks-cond.ks-inline { background:none; box-shadow:none; }
    .dy-row { position:absolute; left:0; right:0; display:flex; align-items:center; gap:8px; padding:0 10px; cursor:pointer; font-size:14px; border-bottom:1px solid #F0F2F6; }
    .dy-row:hover { background:#F5F8FD; } .dy-row[aria-selected="true"] { background:#DCE7FB; }
    .dy-head { position:absolute; left:0; right:0; display:flex; align-items:center; justify-content:space-between; padding:0 10px; background:#F1F4F9; color:#5B6472; font-size:11px; letter-spacing:.06em; text-transform:uppercase; font-weight:600; border-bottom:1px solid #E3E6EB; }
    .dy-tbl table { border-collapse:collapse; width:100%; font-size:12px; } .dy-tbl th, .dy-tbl td { border:1px solid #D4DAE3; padding:3px 8px; text-align:left; } .dy-tbl th { background:#F1F4F9; font-weight:600; } .dy-tbl td:not(:first-child), .dy-tbl th:not(:first-child) { text-align:right; }
    .dy-thumb { border:1px solid #D4DAE3; border-radius:6px; padding:6px; background:#fff; cursor:pointer; text-align:left; } .dy-thumb[aria-pressed="true"] { border-color:#3560C1; box-shadow:0 0 0 2px #C9D8F5; }
  `;
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

  /* ====================================================================== */
  /* The editor part                                                          */
  /* ====================================================================== */
  function create(ctx) {
    const { page, S, $, FIELDS, VARIANTS, elOf } = ctx;
    const byId = new Map(FIELDS.map((f) => [f.id, f]));
    const fieldBy = (id) => byId.get(id);
    S.dyn = { recent: ['invname', 'mfee', 'size'], q: '', cursor: {} };
    const FORM_ORDER = [...new Set(FIELDS.map((f) => f.form))];
    const secOf = (el) => el && el.closest('.ks-sec');
    const editable = (el) => { const s = secOf(el); return !!s && ctx.isEditing(s); };
    const usedMap = () => { const m = {}; page.querySelectorAll('.ks-field').forEach((c) => { m[c.dataset.field] = (m[c.dataset.field] || 0) + 1; }); return m; };
    /* The dialog hands focus back to the page as it closes, which moves the selection. Select the new object after that. */
    const later = (fn) => setTimeout(fn, 90);
    const remember = (id) => { const r = S.dyn.recent; const i = r.indexOf(id); if (i >= 0) r.splice(i, 1); r.unshift(id); r.length = Math.min(r.length, 8); };

    /* ---------- searching the field list ---------- */
    const tokens = (q) => q.toLowerCase().split(/\s+/).filter(Boolean);
    const hay = (f) => `${f.name} ${f.form} ${TYPE_LABEL[f.type]} ${f.qid}`.toLowerCase();
    function searchFields(q, type = 'all') {
      const toks = tokens(q);
      const list = FIELDS.filter((f) => (type === 'all' || f.type === type) && toks.every((t) => hay(f).includes(t)));
      if (toks.length) { const phrase = toks.join(' '); const rank = (f) => { const n = f.name.toLowerCase(); return n.startsWith(phrase) ? 0 : n.includes(phrase) ? 1 : toks.every((t) => n.includes(t)) ? 2 : 3; }; list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)); }
      return list;
    }
    const recentFields = () => S.dyn.recent.map(fieldBy).filter(Boolean);

    /* ---------- placing things ---------- */
    function insertField(id) {
      const body = ctx.restore(); if (!body) return false;
      document.execCommand('insertHTML', false, ctx.fc(id) + '&nbsp;');
      ctx.paintChips(); ctx.markDirty(); remember(id);
      const sel = window.getSelection(); if (sel.rangeCount) S.lastRange = sel.getRangeAt(0).cloneRange();
      return true;
    }
    function placeBlock(node) {
      const body = ctx.restore(); if (!body) return null;
      const from = elOf(S.lastRange.commonAncestorContainer), host = from.closest('.ks-cond-body') || body;
      let blk = from; while (blk && blk.parentElement !== host) blk = blk.parentElement;
      if (blk) blk.after(node); else host.appendChild(node);
      if (!node.nextElementSibling) { const p = document.createElement('p'); p.innerHTML = '<br>'; node.after(p); }
      return node;
    }
    const inlineCondHtml = (field, comp, val, inner) => `<span class="ks-cond ks-inline" data-field="${field}" data-comp="${comp}" data-val="${esc(val)}"><span class="ks-cond-head" contenteditable="false" role="button" tabindex="0">${ctx.condLabel(field, comp, val)}</span><span class="ks-cond-body">${inner}</span></span>`;

    /* ====================================================================== */
    /* The Insert dynamic content window                                        */
    /* ====================================================================== */
    function open(o = {}) {
      const ex = o.existing || null;
      const exKind = ex ? (ex.classList.contains('ks-field') ? 'field' : ex.classList.contains('ks-cond') ? 'condition' : 'dataview') : null;
      if (!ex && !ctx.canEdit()) return;
      const st = { tab: exKind || o.tab || 'field', q: o.q || '', form: 'all', type: 'all', sel: null, rows: [], comp: 'is', val: '', style: 'block',
        dvQ: '', dvWb: 'all', dvSort: 'name', dvPage: 1, dv: null, snap: 'live', snapMajor: 'all', who: 0, whoQ: '', whoPage: 1, mode: 'both', chart: null };
      if (ex && exKind === 'field') st.sel = ex.dataset.field;
      if (ex && exKind === 'condition') { st.sel = ex.dataset.field; st.comp = ex.dataset.comp; st.val = ex.dataset.val; st.style = ex.classList.contains('ks-inline') ? 'inline' : 'block'; }
      if (!ex && S.lastRange && !S.lastRange.collapsed) st.style = 'inline';
      if (ex && exKind === 'dataview') { st.dv = ex.dataset.dv; st.snap = ex.dataset.snap; st.who = +ex.dataset.who || 0; st.mode = ex.dataset.mode; st.chart = ex.dataset.chart || null; st.dvQ = viewBy(st.dv).name; }
      const insertRange = S.lastRange;
      const TABS = [['field', 'Data field', 'data_object', FIELDS.length], ['condition', 'Condition', 'call_split', null], ['dataview', 'Data view', 'table_chart', VIEWS.length]];
      const titles = { field: 'Change data field', condition: 'Edit condition', dataview: 'Change data view' };
      const confirmLabel = () => (ex ? 'Apply' : st.tab === 'field' ? 'Insert field' : st.tab === 'condition' ? 'Add condition' : 'Insert data view');
      const box = KS.dialog({
        title: ex ? titles[exKind] : 'Insert dynamic content', confirm: confirmLabel(), size: 'max-w-6xl',
        body: `<div class="flex flex-col h-[min(560px,calc(90vh-200px))]">
          ${ex ? '' : `<div role="tablist" aria-label="Kind of dynamic content" class="flex gap-xs border-b border-light-outline-subtle mb-sm">${TABS.map(([k, l, ic, n]) => `<button type="button" role="tab" data-dtab="${k}" class="inline-flex items-center gap-xs px-md py-xs -mb-px border-b-2 text-label-lg">${icon(ic, 18)}${l}${n ? `<span class="text-label-sm text-light-on-surface-muted">${n}</span>` : ''}</button>`).join('')}</div>`}
          <div id="dyPane" class="flex flex-1 min-h-0 gap-md"></div></div>`,
        onConfirm: (b) => commit(b),
      });
      const $b = (s) => box.querySelector(s), pane = $b('#dyPane'), okBtn = $b('[data-confirm]');
      const tabBtns = () => [...box.querySelectorAll('[data-dtab]')];

      /* ----- shared bits ----- */
      const syncOk = () => {
        const bad = st.tab === 'dataview' ? !st.dv : !st.sel;
        okBtn.disabled = bad; okBtn.style.opacity = bad ? '.45' : ''; okBtn.textContent = confirmLabel();
        tabBtns().forEach((b) => { const on = b.dataset.dtab === st.tab; b.setAttribute('aria-selected', String(on)); b.className = `inline-flex items-center gap-xs px-md py-xs -mb-px border-b-2 text-label-lg ${on ? 'border-light-primary text-light-primary font-semibold' : 'border-transparent text-light-on-surface-variant hover:bg-light-surface-subtle'}`; });
      };
      const usedNow = usedMap();

      /* ===== Field browser (data field and condition) ===== */
      const ROW = 34; let list, inner, toks = [];
      function buildRows() {
        toks = tokens(st.q);
        const all = searchFields(st.q, st.type);
        st.counts = { all: all.length, used: all.filter((f) => usedNow[f.id]).length, recent: all.filter((f) => S.dyn.recent.includes(f.id)).length, forms: {} };
        all.forEach((f) => { st.counts.forms[f.form] = (st.counts.forms[f.form] || 0) + 1; });
        let shown = all;
        if (st.form === 'used') shown = all.filter((f) => usedNow[f.id]);
        else if (st.form === 'recent') shown = S.dyn.recent.map(fieldBy).filter((f) => f && all.includes(f));
        else if (st.form !== 'all') shown = all.filter((f) => f.form === st.form);
        const rows = [], grouped = !toks.length && (st.form === 'all' || st.form === 'used');
        if (grouped) { shown = shown.map((f, i) => [f, i]).sort((a, b) => FORM_ORDER.indexOf(a[0].form) - FORM_ORDER.indexOf(b[0].form) || a[1] - b[1]).map((x) => x[0]); let cur = null; shown.forEach((f) => { if (f.form !== cur) { cur = f.form; rows.push({ h: cur, n: shown.filter((x) => x.form === cur).length }); } rows.push({ f }); }); } else shown.forEach((f) => rows.push({ f }));
        st.rows = rows; st.shownN = shown.length;
        if (!shown.some((f) => f.id === st.sel)) st.sel = shown.length ? shown[0].id : null;
      }
      function paintForms() {
        const forms = FORM_ORDER;
        const item = (k, label, n, ic) => `<button type="button" data-form="${esc(k)}" aria-pressed="${st.form === k}" class="w-full flex items-center justify-between gap-xs px-sm py-xs rounded-sm text-body-sm text-left ${st.form === k ? 'bg-light-primary-container text-light-primary font-semibold' : 'hover:bg-light-surface-subtle'} ${n ? '' : 'opacity-45'}"><span class="flex items-center gap-xs min-w-0">${ic ? icon(ic, 16) : ''}<span class="truncate">${esc(label)}</span></span><span class="text-label-sm text-light-on-surface-muted">${n}</span></button>`;
        $b('#dyForms').innerHTML = `${item('all', 'All fields', st.counts.all, 'apps')}${item('used', 'In this document', st.counts.used, 'article')}${item('recent', 'Recently used', st.counts.recent, 'history')}
          <p class="px-sm pt-sm pb-xs text-label-sm uppercase tracking-wider text-light-on-surface-muted">Forms (${forms.length})</p>${forms.map((f) => item(f, f, st.counts.forms[f] || 0)).join('')}`;
      }
      function rowHtml(r, i) {
        if (r.h != null) return `<div class="dy-head" style="top:${i * ROW}px;height:${ROW}px"><span>${esc(r.h)}</span><span>${r.n}</span></div>`;
        const f = r.f, on = f.id === st.sel, u = usedNow[f.id];
        return `<div class="dy-row" role="option" id="dyo-${f.id}" data-fid="${f.id}" aria-selected="${on}" style="top:${i * ROW}px;height:${ROW}px"><span class="flex-1 min-w-0 truncate">${hl(f.name, toks)}</span>${toks.length || st.form !== 'all' && st.form !== 'used' ? `<span class="text-label-sm text-light-on-surface-muted truncate max-w-[9rem]">${hl(f.form, toks)}</span>` : ''}<span class="text-label-sm text-light-on-surface-muted shrink-0">${TYPE_LABEL[f.type]}</span>${u ? `<span class="shrink-0 text-label-sm px-xs rounded-sm bg-light-info-container text-light-on-info-container" title="Already in this document">\u00D7${u}</span>` : ''}</div>`;
      }
      function paintList() {
        if (!st.rows.length) { inner.innerHTML = `<p class="p-lg text-center text-body-md text-light-on-surface-variant">No fields match \u201C${esc(st.q)}\u201D.<br><span class="text-body-sm">Try fewer words, or choose All fields.</span></p>`; inner.style.height = 'auto'; return; }
        inner.style.height = st.rows.length * ROW + 'px';
        const top = list.scrollTop, h = Math.min(list.clientHeight || 420, 900), a = Math.max(0, Math.floor(top / ROW) - 6), z = Math.min(st.rows.length, Math.ceil((top + h) / ROW) + 6);
        inner.innerHTML = st.rows.slice(a, z).map((r, i) => rowHtml(r, a + i)).join('');
        inner.dataset.rendered = String(z - a);
      }
      const selIndex = () => st.rows.findIndex((r) => r.f && r.f.id === st.sel);
      function reveal() {
        const i = selIndex(); if (i < 0) return; const h = list.clientHeight;
        const topEdge = i * ROW - (st.rows[i - 1] && st.rows[i - 1].h != null ? ROW : 0);
        if (topEdge < list.scrollTop) list.scrollTop = topEdge; else if ((i + 1) * ROW > list.scrollTop + h) list.scrollTop = (i + 1) * ROW - h;
      }
      function move(d) {
        let i = selIndex(); const n = st.rows.length; if (!n) return;
        do { i += d; } while (i >= 0 && i < n && st.rows[i].h != null);
        if (i < 0 || i >= n) return; selectField(st.rows[i].f.id, true);
      }
      function selectField(id, scroll) {
        const changed = st.sel !== id; st.sel = id;
        if (changed && st.tab === 'condition') { const f = fieldBy(id); st.comp = compsFor(f.type)[0]; st.val = ''; }
        if (scroll) reveal();
        paintList(); paintDetail(); syncOk(); const el = $b('#dyQ'); if (el) el.setAttribute('aria-activedescendant', 'dyo-' + id);
      }
      function refilter() {
        buildRows(); paintForms(); $b('#dyCount').textContent = `${st.shownN} of ${FIELDS.length} fields${st.q ? ` match \u201C${st.q}\u201D` : ''}`;
        list.scrollTop = 0; paintList(); reveal(); paintDetail(); syncOk();
      }
      /* detail pane */
      const valueCtl = (f) => {
        if (NO_VALUE.has(st.comp)) return '<p class="text-body-sm text-light-on-surface-muted">No value needed.</p>';
        const multi = (st.comp === 'has' || st.comp === 'not') && f.answers; if (f.answers && !multi && !f.answers.includes(st.val)) st.val = f.answers[0];
        const cur = st.val.split('|');
        if (multi) return `<fieldset class="max-h-36 overflow-y-auto rounded-sm border border-light-outline-subtle p-xs">${f.answers.map((a, i) => `<label class="flex items-center gap-sm text-body-md py-0.5"><input type="checkbox" data-cv="${esc(a)}" ${cur.includes(a) ? 'checked' : ''} class="rounded-sm text-light-primary focus:ring-0">${esc(a)}</label>`).join('')}</fieldset>`;
        if (f.answers) return `<select id="cdVal" class="w-full rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md focus:border-light-primary focus:ring-0">${f.answers.map((a) => `<option value="${esc(a)}" ${a === st.val ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>`;
        const t = f.type === 'DATE' ? 'date' : f.type === 'NUMBER' ? 'number" step="any' : 'text';
        return `<input id="cdVal" type="${t}" value="${esc(st.val)}" list="cdSug" placeholder="${f.type === 'NUMBER' ? 'A number' : f.type === 'DATE' ? '' : 'Type a value or pick one'}" class="w-full rounded-sm border border-light-outline text-body-md focus:border-light-primary focus:ring-0"><datalist id="cdSug">${VARIANTS.map((v) => (f.type === 'TEXT' ? `<option value="${esc(f.v[v.id] || '')}">` : '')).join('')}</datalist>`;
      };
      const readVal = () => { const c = [...box.querySelectorAll('[data-cv]:checked')]; if (box.querySelector('[data-cv]')) return c.map((x) => x.dataset.cv).join('|'); const v = $b('#cdVal'); return v ? v.value.trim() : ''; };
      function shownTo() {
        const f = fieldBy(st.sel); if (!f) return '';
        const need = !NO_VALUE.has(st.comp) && !st.val;
        if (need) return '<p class="text-body-sm text-light-on-surface-muted">Enter a value to see who this is shown to.</p>';
        return `<ul>${VARIANTS.map((v) => { const ok = evalCmp(f.v[v.id], st.comp, st.val); return `<li class="flex items-center gap-sm text-body-md py-0.5">${icon(ok ? 'check_circle' : 'cancel', 16, ok ? 'text-light-success' : 'text-light-on-surface-muted')}<span class="${ok ? '' : 'text-light-on-surface-muted'}">${esc(v.name)}</span><span class="ml-auto font-mono text-mono-sm text-light-on-surface-muted truncate max-w-[9rem]">${esc(f.v[v.id] || '')}</span></li>`; }).join('')}</ul>`;
      }
      function paintDetail() {
        const el = $b('#dyDetail'); if (!el) return; const f = fieldBy(st.sel);
        if (!f) { el.innerHTML = '<p class="text-body-sm text-light-on-surface-muted">Choose a field on the left.</p>'; return; }
        const u = usedNow[f.id] || 0;
        const info = `<h3 class="text-title-sm break-words">${esc(f.name)}</h3><p class="text-body-sm text-light-on-surface-variant mb-sm">${esc(f.form)} \u00B7 ${TYPE_LABEL[f.type]} \u00B7 ${f.qid}${u ? ` \u00B7 in this document \u00D7${u}` : ''}</p>`;
        const vals = `<table class="w-full text-body-sm mb-sm"><tbody>${VARIANTS.map((v) => `<tr class="border-b border-light-outline-subtle"><td class="py-xs pr-sm text-light-on-surface-variant">${esc(v.name)}</td><td class="py-xs text-right font-mono text-mono-sm break-words">${esc(f.v[v.id] || '')}</td></tr>`).join('')}</tbody></table>`;
        if (st.tab === 'field') {
          el.innerHTML = `${info}<h4 class="text-label-lg mb-xs">Value for each variant</h4>${vals}
            ${f.answers ? `<h4 class="text-label-lg mb-xs">Answers</h4><p class="text-body-sm text-light-on-surface-variant mb-sm">${f.answers.map(esc).join(' \u00B7 ')}</p>` : ''}
            ${ex ? '' : `<button type="button" data-keep class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle">${icon('playlist_add', 16)}Insert and keep open</button>
            <p class="text-body-sm text-light-on-surface-muted mt-xs min-h-[1.25rem]" id="dyMsg">Enter inserts. Arrow keys move through the list.</p>`}`;
          return;
        }
        const comps = compsFor(f.type, st.comp);
        el.innerHTML = `${info}
          <label for="cdComp" class="block text-label-md text-light-on-surface-variant mb-xs">Comparison</label>
          <select id="cdComp" class="w-full rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md mb-sm focus:border-light-primary focus:ring-0">${comps.map((k) => `<option value="${k}" ${k === st.comp ? 'selected' : ''}>${esc(compLabel(k, f.type))}</option>`).join('')}</select>
          <p class="block text-label-md text-light-on-surface-variant mb-xs" id="cdValLabel">Value</p><div id="cdValWrap" class="mb-sm">${valueCtl(f)}</div>
          <fieldset class="mb-sm"><legend class="block text-label-md text-light-on-surface-variant mb-xs">Show or hide</legend>
            <label class="flex items-start gap-sm text-body-md py-0.5"><input type="radio" name="cdStyle" value="block" ${st.style === 'block' ? 'checked' : ''} ${ex ? 'disabled' : ''} class="mt-1 text-light-primary focus:ring-0"><span>The whole paragraph<span class="block text-body-sm text-light-on-surface-muted">The paragraph with your cursor</span></span></label>
            <label class="flex items-start gap-sm text-body-md py-0.5"><input type="radio" name="cdStyle" value="inline" ${st.style === 'inline' ? 'checked' : ''} ${ex || (insertRange && insertRange.collapsed) ? 'disabled' : ''} class="mt-1 text-light-primary focus:ring-0"><span>Only the selected words<span class="block text-body-sm text-light-on-surface-muted">${!ex && insertRange && insertRange.collapsed ? 'Select some words first to use this' : 'Inline, within the sentence'}</span></span></label></fieldset>
          <h4 class="text-label-lg mb-xs">Shown to</h4><div id="cdShown">${shownTo()}</div>`;
      }

      /* ===== Data view browser ===== */
      const PAGE = 20, WPAGE = 6;
      function viewsMatching() {
        const toks2 = tokens(st.dvQ);
        let l = VIEWS.filter((v) => (st.dvWb === 'all' || v.workbook === st.dvWb) && toks2.every((t) => `${v.name} ${v.workbook}`.toLowerCase().includes(t)));
        l = st.dvSort === 'recent' ? l.sort((a, b) => b.ts - a.ts || a.name.localeCompare(b.name)) : st.dvSort === 'charts' ? l.sort((a, b) => b.charts.length - a.charts.length || a.name.localeCompare(b.name)) : l.sort((a, b) => a.name.localeCompare(b.name));
        return { l, toks: toks2 };
      }
      function paintViews() {
        const { l, toks: tk } = viewsMatching(), pages = Math.max(1, Math.ceil(l.length / PAGE)); st.dvPage = Math.min(st.dvPage, pages);
        const a = (st.dvPage - 1) * PAGE, rows = l.slice(a, a + PAGE);
        $b('#dvList').innerHTML = rows.length ? rows.map((v) => `<button type="button" role="option" data-dvid="${v.id}" aria-selected="${v.id === st.dv}" class="w-full text-left px-sm py-xs border-b border-light-outline-subtle ${v.id === st.dv ? 'bg-light-primary-container' : 'hover:bg-light-surface-subtle'}"><span class="block text-body-md truncate">${hl(v.name, tk)}</span><span class="flex items-center gap-xs text-label-sm text-light-on-surface-muted"><span class="truncate">${esc(v.workbook)}</span><span class="shrink-0">\u00B7 ${v.charts.length ? v.charts.length + (v.charts.length === 1 ? ' chart' : ' charts') : 'table only'}</span><span class="shrink-0 ml-auto">${esc(v.refreshed.replace(' 2026', ''))}</span></span></button>`).join('')
          : `<p class="p-lg text-center text-body-md text-light-on-surface-variant">No data views match.</p>`;
        $b('#dvCount').textContent = l.length ? `${a + 1}\u2013${Math.min(a + PAGE, l.length)} of ${l.length} data views` : '0 data views';
        $b('#dvPrev').disabled = st.dvPage <= 1; $b('#dvNext').disabled = st.dvPage >= pages;
      }
      function paintOpts() {
        const el = $b('#dvOpts'); if (!st.dv) { el.innerHTML = '<p class="text-body-sm text-light-on-surface-muted">Choose a data view to pick its snapshot and who the data is for.</p>'; return; }
        const snaps = SNAPS.filter((s) => st.snapMajor === 'all' || s.major === st.snapMajor || s.key === 'live');
        const tk = tokens(st.whoQ), pool = WHO.filter((w) => tk.every((t) => `${w.name} ${w.id}`.toLowerCase().includes(t))), pages = Math.max(1, Math.ceil(pool.length / WPAGE)); st.whoPage = Math.min(st.whoPage, pages);
        const rows = pool.slice((st.whoPage - 1) * WPAGE, st.whoPage * WPAGE), withDefault = st.whoPage === 1 && !tk.length;
        el.innerHTML = `<h4 class="text-label-lg mb-xs">Snapshot</h4>
          <label for="dvMajor" class="sr-only">Version</label><select id="dvMajor" class="w-full rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-sm mb-xs focus:border-light-primary focus:ring-0"><option value="all" ${st.snapMajor === 'all' ? 'selected' : ''}>All versions</option><option value="3" ${st.snapMajor === '3' ? 'selected' : ''}>Version 3</option><option value="2" ${st.snapMajor === '2' ? 'selected' : ''}>Version 2</option></select>
          <div role="listbox" aria-label="Snapshots" class="rounded-sm border border-light-outline-subtle mb-md">${snaps.map((s) => `<button type="button" role="option" data-snap="${s.key}" aria-selected="${s.key === st.snap}" class="w-full text-left px-sm py-xs border-b border-light-outline-subtle last:border-0 ${s.key === st.snap ? 'bg-light-primary-container' : 'hover:bg-light-surface-subtle'}"><span class="block text-body-md ${s.key === 'live' ? 'font-semibold' : ''}">${esc(s.label)}</span><span class="block text-label-sm text-light-on-surface-muted">${esc(s.sub)}</span></button>`).join('')}</div>
          <h4 class="text-label-lg mb-xs">Data is for</h4>
          <input id="dvWhoQ" type="search" value="${esc(st.whoQ)}" placeholder="Search by name or ID" aria-label="Search stakeholders" class="w-full rounded-sm border border-light-outline text-body-sm mb-xs focus:border-light-primary focus:ring-0">
          <div role="listbox" aria-label="Stakeholders" class="rounded-sm border border-light-outline-subtle">${withDefault ? `<button type="button" role="option" data-who="0" aria-selected="${!st.who}" class="w-full text-left px-sm py-xs border-b border-light-outline-subtle ${!st.who ? 'bg-light-primary-container' : 'hover:bg-light-surface-subtle'}"><span class="block text-body-sm">Default (everyone)</span></button>` : ''}
            ${rows.map((w) => `<button type="button" role="option" data-who="${w.id}" aria-selected="${st.who === w.id}" class="w-full text-left px-sm py-xs border-b border-light-outline-subtle last:border-0 ${st.who === w.id ? 'bg-light-primary-container' : 'hover:bg-light-surface-subtle'}"><span class="block text-body-sm truncate">${hl(w.name, tk)}</span><span class="block text-label-sm text-light-on-surface-muted">ID ${w.id}</span></button>`).join('')}</div>
          <div class="flex items-center justify-between mt-xs text-label-sm text-light-on-surface-muted"><button type="button" id="dvWhoPrev" ${st.whoPage <= 1 ? 'disabled' : ''} class="px-xs rounded-sm hover:bg-light-surface-subtle disabled:opacity-40">Previous</button><span>${pool.length} stakeholders</span><button type="button" id="dvWhoNext" ${st.whoPage >= pages ? 'disabled' : ''} class="px-xs rounded-sm hover:bg-light-surface-subtle disabled:opacity-40">Next</button></div>`;
      }
      function paintPrev() {
        const el = $b('#dvPrev2'); const v = st.dv && viewBy(st.dv);
        if (!v) { el.innerHTML = '<div class="h-full flex items-center justify-center text-body-md text-light-on-surface-muted text-center px-lg">Choose a data view on the left.<br>The table and its charts appear here before you insert them.</div>'; return; }
        if (!v.charts.length && st.mode !== 'table') st.mode = 'table';
        if (v.charts.length && !v.charts.some((c) => c.id === st.chart)) st.chart = v.charts[0].id;
        const ch = v.charts.find((c) => c.id === st.chart), mk = (k, l, ic) => `<button type="button" data-dmode="${k}" aria-pressed="${st.mode === k}" ${k !== 'table' && !v.charts.length ? 'disabled' : ''} class="inline-flex items-center gap-xs px-md py-xs text-label-md border border-light-outline first:rounded-l-sm last:rounded-r-sm -ml-px first:ml-0 ${st.mode === k ? 'bg-light-primary-container text-light-primary font-semibold' : 'bg-light-surface hover:bg-light-surface-subtle'} disabled:opacity-40 disabled:cursor-not-allowed">${icon(ic, 16)}${l}</button>`;
        el.innerHTML = `<div class="flex items-start justify-between gap-md mb-sm"><div class="min-w-0"><h3 class="text-title-sm break-words">${esc(v.name)}</h3><p class="text-body-sm text-light-on-surface-variant">${esc(v.workbook)} \u00B7 ${esc(snapBy(st.snap).label)} \u00B7 for ${esc(whoName(st.who))}</p></div><div role="group" aria-label="Insert as" class="flex shrink-0">${mk('table', 'Table', 'table')}${mk('chart', 'Chart', 'bar_chart')}${mk('both', 'Table and chart', 'view_agenda')}</div></div>
          <h4 class="text-label-lg mb-xs">Charts ${v.charts.length ? `(${v.charts.length})` : ''}</h4>
          ${v.charts.length ? `<div class="grid grid-cols-2 gap-sm mb-md">${v.charts.map((c) => `<button type="button" class="dy-thumb" data-chart="${c.id}" aria-pressed="${c.id === st.chart}" aria-label="${esc(c.name)}"><span class="flex items-center gap-xs text-label-md mb-xs">${icon(CHART_ICON[c.type], 16)}<span class="truncate">${esc(CHART_LABEL[c.type])}</span></span>${chartHtml(v, c, st.snap)}</button>`).join('')}</div>` : '<p class="text-body-sm text-light-on-surface-muted mb-md">This data view has no charts. It can be inserted as a table.</p>'}
          <h4 class="text-label-lg mb-xs">Preview</h4>
          <div class="rounded-sm border border-light-outline-subtle p-sm bg-light-surface overflow-x-auto">${st.mode !== 'chart' ? `<div class="mb-sm dy-tbl">${tableHtml(v, st.snap)}</div>` : ''}${st.mode !== 'table' && ch ? `<div class="max-w-md">${chartHtml(v, ch, st.snap)}</div>` : ''}</div>`;
      }

      /* ===== Mount a tab ===== */
      function mount() {
        if (st.tab === 'dataview') {
          pane.innerHTML = `<section class="w-72 shrink-0 flex flex-col min-h-0 border-r border-light-outline-subtle pr-md">
              <label for="dvQ" class="sr-only">Search data views</label><input id="dvQ" type="search" value="${esc(st.dvQ)}" placeholder="Search ${VIEWS.length} data views" class="w-full rounded-sm border border-light-outline text-body-md mb-xs focus:border-light-primary focus:ring-0">
              <div class="grid grid-cols-2 gap-xs mb-xs"><div><label for="dvWb" class="sr-only">Workbook</label><select id="dvWb" class="w-full rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0"><option value="all">All workbooks</option>${WORKBOOKS.map((w) => `<option value="${esc(w[0])}" ${st.dvWb === w[0] ? 'selected' : ''}>${esc(w[0])}</option>`).join('')}</select></div>
              <div><label for="dvSort" class="sr-only">Sort</label><select id="dvSort" class="w-full rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-sm focus:border-light-primary focus:ring-0"><option value="name" ${st.dvSort === 'name' ? 'selected' : ''}>Name A to Z</option><option value="recent" ${st.dvSort === 'recent' ? 'selected' : ''}>Recently refreshed</option><option value="charts" ${st.dvSort === 'charts' ? 'selected' : ''}>Most charts</option></select></div></div>
              <p id="dvCount" class="text-body-sm text-light-on-surface-variant mb-xs" aria-live="polite"></p>
              <div id="dvList" role="listbox" aria-label="Data views" class="flex-1 min-h-0 overflow-y-auto rounded-sm border border-light-outline-subtle"></div>
              <div class="flex items-center justify-between mt-xs"><button type="button" id="dvPrev" class="px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md hover:bg-light-surface-subtle disabled:opacity-40">Previous</button><button type="button" id="dvNext" class="px-sm py-xs rounded-sm border border-light-outline-subtle text-label-md hover:bg-light-surface-subtle disabled:opacity-40">Next</button></div></section>
            <section id="dvOpts" class="w-56 shrink-0 overflow-y-auto border-r border-light-outline-subtle pr-md"></section>
            <section id="dvPrev2" class="flex-1 min-w-0 overflow-y-auto"></section>`;
          paintViews(); paintOpts(); paintPrev(); syncOk(); const q = $b('#dvQ'); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
          return;
        }
        pane.innerHTML = `<aside id="dyForms" aria-label="Forms" class="w-52 shrink-0 overflow-y-auto border-r border-light-outline-subtle pr-sm"></aside>
          <section class="flex-1 min-w-0 flex flex-col min-h-0">
            <div class="flex gap-sm mb-xs"><div class="relative flex-1">${icon('search', 18, 'absolute left-sm top-1/2 -translate-y-1/2 text-light-on-surface-muted')}<input id="dyQ" type="search" role="combobox" aria-expanded="true" aria-controls="dyList" value="${esc(st.q)}" placeholder="Search ${FIELDS.length} fields by name, form or ID" aria-label="Search data fields" class="w-full rounded-sm border border-light-outline text-body-md pl-9 focus:border-light-primary focus:ring-0"></div>
              <label for="dyType" class="sr-only">Field type</label><select id="dyType" class="rounded-sm border border-light-outline bg-light-surface px-sm py-xs text-body-md focus:border-light-primary focus:ring-0"><option value="all">All types</option>${Object.entries(TYPE_LABEL).map(([k, l]) => `<option value="${k}" ${st.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
            <p id="dyCount" class="text-body-sm text-light-on-surface-variant mb-xs" aria-live="polite"></p>
            <div id="dyList" role="listbox" aria-label="Data fields" class="relative flex-1 min-h-0 overflow-y-auto rounded-sm border border-light-outline-subtle bg-light-surface"><div id="dyInner" class="relative"></div></div></section>
          <aside id="dyDetail" aria-label="Field details" class="w-80 shrink-0 overflow-y-auto border-l border-light-outline-subtle pl-md"></aside>`;
        list = $b('#dyList'); inner = $b('#dyInner'); if (window.ResizeObserver) new ResizeObserver(() => { if (list.isConnected) paintList(); }).observe(list);
        refilter(); const q = $b('#dyQ'); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
        const si = selIndex(); if (si >= 0) reveal();
      }

      /* ===== Events ===== */
      box.addEventListener('click', (e) => {
        const t = e.target.closest('[data-dtab]'); if (t) { st.tab = t.dataset.dtab; if (st.tab !== 'dataview' && !st.sel) st.sel = null; mount(); return; }
        const fm = e.target.closest('[data-form]'); if (fm) { st.form = fm.dataset.form; list.scrollTop = 0; refilter(); $b('#dyQ').focus(); return; }
        const row = e.target.closest('.dy-row'); if (row) { selectField(row.dataset.fid); $b('#dyQ').focus(); return; }
        if (e.target.closest('[data-keep]')) { const f = fieldBy(st.sel); if (f) { S.lastRange = insertRange && S.lastRange; if (insertField(f.id)) { usedNow[f.id] = (usedNow[f.id] || 0) + 1; const m = $b('#dyMsg'); if (m) m.textContent = `Inserted \u201C${f.name}\u201D. Choose another.`; paintList(); paintForms(); box.querySelector('#dyQ').focus(); } } return; }
        const dv = e.target.closest('[data-dvid]'); if (dv) { if (st.dv !== dv.dataset.dvid) { st.dv = dv.dataset.dvid; st.chart = null; if (!viewBy(st.dv).charts.length) st.mode = 'table'; else if (st.mode === 'table' && !ex) st.mode = 'both'; } paintViews(); paintOpts(); paintPrev(); syncOk(); return; }
        const sn = e.target.closest('[data-snap]'); if (sn) { st.snap = sn.dataset.snap; paintOpts(); paintPrev(); return; }
        const wh = e.target.closest('[data-who]'); if (wh) { st.who = +wh.dataset.who; paintOpts(); paintPrev(); return; }
        const md = e.target.closest('[data-dmode]'); if (md && !md.disabled) { st.mode = md.dataset.dmode; paintPrev(); return; }
        const ch = e.target.closest('[data-chart]'); if (ch) { st.chart = ch.dataset.chart; if (st.mode === 'table') st.mode = 'both'; paintPrev(); return; }
        if (e.target.closest('#dvPrev')) { st.dvPage--; paintViews(); return; } if (e.target.closest('#dvNext')) { st.dvPage++; paintViews(); return; }
        if (e.target.closest('#dvWhoPrev')) { st.whoPage--; paintOpts(); return; } if (e.target.closest('#dvWhoNext')) { st.whoPage++; paintOpts(); return; }
      });
      box.addEventListener('dblclick', (e) => { const row = e.target.closest('.dy-row'); if (row && st.tab === 'field') okBtn.click(); const dv = e.target.closest('[data-dvid]'); if (dv) okBtn.click(); });
      box.addEventListener('input', (e) => {
        const id = e.target.id;
        if (id === 'dyQ') { st.q = e.target.value; refilter(); }
        else if (id === 'dvQ') { st.dvQ = e.target.value; st.dvPage = 1; paintViews(); }
        else if (id === 'dvWhoQ') { st.whoQ = e.target.value; st.whoPage = 1; paintOpts(); const w = $b('#dvWhoQ'); w.focus(); w.setSelectionRange(w.value.length, w.value.length); }
        else if (id === 'cdVal') { st.val = readVal(); $b('#cdShown').innerHTML = shownTo(); }
      });
      box.addEventListener('change', (e) => {
        const id = e.target.id;
        if (id === 'dyType') { st.type = e.target.value; refilter(); }
        else if (id === 'dvWb') { st.dvWb = e.target.value; st.dvPage = 1; paintViews(); }
        else if (id === 'dvSort') { st.dvSort = e.target.value; st.dvPage = 1; paintViews(); }
        else if (id === 'dvMajor') { st.snapMajor = e.target.value; if (!snapBy(st.snap) || (st.snapMajor !== 'all' && snapBy(st.snap).major !== st.snapMajor && st.snap !== 'live')) st.snap = 'live'; paintOpts(); paintPrev(); }
        else if (id === 'cdComp') { st.comp = e.target.value; st.val = NO_VALUE.has(st.comp) ? '' : st.val; $b('#cdValWrap').innerHTML = valueCtl(fieldBy(st.sel)); $b('#cdShown').innerHTML = shownTo(); }
        else if (id === 'cdVal' || e.target.matches('[data-cv]')) { st.val = readVal(); $b('#cdShown').innerHTML = shownTo(); }
        else if (e.target.name === 'cdStyle') st.style = e.target.value;
      });
      box.addEventListener('keydown', (e) => {
        if (e.target.id === 'dyQ') {
          if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
          else if (e.key === 'PageDown') { e.preventDefault(); for (let i = 0; i < 8; i++) move(1); } else if (e.key === 'PageUp') { e.preventDefault(); for (let i = 0; i < 8; i++) move(-1); }
          else if (e.key === 'Enter') { e.preventDefault(); if (st.tab === 'field') okBtn.click(); else { const c = $b('#cdComp'); if (c) c.focus(); } }
        }
        if (e.key === 'Enter' && e.target.id === 'dvQ') { e.preventDefault(); const first = $b('[data-dvid]'); if (first) first.click(); }
      });

      /* ===== Commit ===== */
      function commit(b) {
        if (st.tab === 'field') {
          const f = fieldBy(st.sel); if (!f) return false;
          if (ex) { ex.dataset.field = f.id; ctx.paintChips(); ctx.touch(secOf(ex)); remember(f.id); ctx.refresh(); return; }
          S.lastRange = insertRange || S.lastRange; if (!insertField(f.id)) return false; ctx.refresh({ panel: S.panel === 'dynamic' });
          return;
        }
        if (st.tab === 'condition') {
          const f = fieldBy(st.sel); if (!f) return false; const comp = st.comp, val = readVal() || st.val;
          if (!NO_VALUE.has(comp) && !val) { KS.toast('Enter a value for the condition.'); return false; }
          if (ex) {
            ex.dataset.field = f.id; ex.dataset.comp = comp; ex.dataset.val = val; ex.querySelector('.ks-cond-head').innerHTML = ctx.condLabel(f.id, comp, val);
            const sec = secOf(ex); ctx.touch(sec); ctx.setSel({ kind: 'cond', el: ex, secId: sec.dataset.sec }); ctx.refresh(); return;
          }
          S.lastRange = insertRange || S.lastRange; const body = ctx.restore(); if (!body) return false;
          const r = S.lastRange; let cond;
          if (st.style === 'inline') {
            const blk = (n) => elOf(n).closest('p, h1, h2, h3, li, td, th');
            if (r.collapsed || blk(r.startContainer) !== blk(r.endContainer)) { KS.toast('Select words within one paragraph for an inline condition.'); return false; }
            const tmp = document.createElement('div'); tmp.innerHTML = inlineCondHtml(f.id, comp, val, ''); cond = tmp.firstElementChild;
            cond.querySelector('.ks-cond-body').appendChild(r.extractContents()); r.insertNode(cond);
          } else {
            const p = elOf(r.commonAncestorContainer).closest('p, h1, h2, h3, ul, ol, table'), host = p && p.closest('.ks-body, .ks-cond-body');
            if (!p || !host) { KS.toast('Put your cursor in a paragraph first.'); return false; }
            const tmp = document.createElement('div'); tmp.innerHTML = ctx.condHtml(f.id, comp, val, ''); cond = tmp.firstElementChild;
            p.replaceWith(cond); cond.querySelector('.ks-cond-body').appendChild(p);
          }
          const sec = secOf(cond); ctx.touch(sec); ctx.refresh(); later(() => { ctx.setSel({ kind: 'cond', el: cond, secId: sec.dataset.sec }); ctx.setPanel('props'); }); return;
        }
        /* data view */
        const v = viewBy(st.dv); if (!v) return false;
        const o = { dv: v.id, snap: st.snap, who: st.who, mode: v.charts.length ? st.mode : 'table', chart: v.charts.length ? (st.chart || v.charts[0].id) : '' };
        if (ex) { Object.assign(ex.dataset, { dv: o.dv, snap: o.snap, who: String(o.who), mode: o.mode, chart: o.chart }); ex.setAttribute('aria-label', 'Data view: ' + v.name); ex.innerHTML = dvbInner(ex); ctx.touch(secOf(ex)); ctx.refresh(); return; }
        S.lastRange = insertRange || S.lastRange; const tmp = document.createElement('div'); tmp.innerHTML = dvbHtml(o); const node = placeBlock(tmp.firstElementChild); if (!node) return false;
        const sec = secOf(node); ctx.touch(sec); ctx.refresh(); later(() => { ctx.setSel({ kind: 'dvb', el: node, secId: sec.dataset.sec }); ctx.setPanel('props'); ctx.flashEl(node); });
      }
      mount();
    }

    /* ====================================================================== */
    /* Selection, properties and the "Dynamic" tab                              */
    /* ====================================================================== */
    function detect(el, sec) {
      const d = el.closest('.ks-dvb'); if (d && sec.contains(d)) return { kind: 'dvb', el: d, secId: sec.dataset.sec };
      return null;
    }
    page.addEventListener('click', (e) => {
      const d = e.target.closest('.ks-dvb'); if (!d || S.view !== 'authoring') return;
      const sec = secOf(d); ctx.setSel({ kind: 'dvb', el: d, secId: sec.dataset.sec });
    });
    page.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.ks-dvb')) { e.preventDefault(); e.target.click(); } });

    function propsBody(s) {
      if (s.kind !== 'dvb' || !s.el || !s.el.isConnected) return null;
      const el = s.el, v = viewBy(el.dataset.dv); if (!v) return null; const sec = secOf(el), can = ctx.isEditing(sec), snap = snapBy(el.dataset.snap);
      const dis = can ? '' : 'disabled';
      const sel = (id, opts, cur) => `<select data-xd="${id}" ${dis} class="w-full rounded-sm border border-light-outline bg-light-surface px-md py-sm text-body-md focus:border-light-primary focus:ring-0 disabled:opacity-60">${opts.map(([k, l]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      return `${ctx.head('table_chart', esc(v.name), 'Data view')}
        ${can ? '' : `<p class="rounded-sm bg-light-info-container text-light-on-info-container px-sm py-sm text-body-sm mb-md">Choose Edit on this content item to change this.</p>`}
        <dl class="mb-md">${ctx.kv('Workbook', esc(v.workbook))}${ctx.kv('Snapshot', esc(snap.label))}${ctx.kv('Data is for', esc(whoName(el.dataset.who)))}${ctx.kv('Refreshed', snap.key === 'live' ? 'At publish' : esc(snap.sub))}${ctx.kv('Charts available', v.charts.length)}</dl>
        <div class="flex flex-col gap-md mb-md">
          <div><label class="block text-label-md text-light-on-surface-variant mb-xs">Insert as</label>${sel('mode', [['table', 'Table'], ['chart', 'Chart'], ['both', 'Table and chart']].filter((m) => v.charts.length || m[0] === 'table'), el.dataset.mode)}</div>
          ${v.charts.length ? `<div><label class="block text-label-md text-light-on-surface-variant mb-xs">Chart</label>${sel('chart', v.charts.map((c) => [c.id, c.name]), el.dataset.chart || v.charts[0].id)}</div>` : ''}
          <div><label class="block text-label-md text-light-on-surface-variant mb-xs">Snapshot</label>${sel('snap', SNAPS.map((x) => [x.key, `${x.label}${x.key === 'live' ? '' : ' \u00B7 ' + x.sub}`]), el.dataset.snap)}</div></div>
        <p class="text-body-sm text-light-on-surface-muted mb-md">${snap.key === 'live' ? 'Live data fills in when the document is published.' : `Fixed to ${esc(snap.label)}. It shows the data as it was on ${esc(snap.sub)}.`}</p>
        <div class="flex flex-col gap-sm"><button type="button" data-xdb="change" ${dis} class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm border border-light-outline text-label-md hover:bg-light-surface-subtle disabled:opacity-40">${icon('swap_horiz', 16)}Change data view\u2026</button>
          <button type="button" data-xdb="remove" ${dis} class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm border border-light-error text-light-error text-label-md hover:bg-light-error-container disabled:opacity-40">${icon('delete_outline', 16)}Remove data view</button></div>`;
    }
    const panel = $('panel');
    panel.addEventListener('change', (e) => {
      const f = e.target.closest('[data-xd]'); if (!f || S.sel.kind !== 'dvb') return; const el = S.sel.el; if (!el || !el.isConnected || !editable(el)) return;
      const k = f.dataset.xd, v = viewBy(el.dataset.dv);
      if (k === 'mode') { el.dataset.mode = f.value; if (f.value !== 'table' && !el.dataset.chart) el.dataset.chart = v.charts[0] ? v.charts[0].id : ''; }
      if (k === 'chart') { el.dataset.chart = f.value; if (el.dataset.mode === 'table') el.dataset.mode = 'both'; }
      if (k === 'snap') el.dataset.snap = f.value;
      el.innerHTML = dvbInner(el); ctx.touch(secOf(el)); ctx.renderPanel();
    });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-xdb]'); if (b && !b.disabled && S.sel.kind === 'dvb') {
        const el = S.sel.el; if (!el || !editable(el)) return;
        if (b.dataset.xdb === 'change') return open({ existing: el });
        const sec = secOf(el); el.remove(); ctx.touch(sec); ctx.setSel({ kind: 'section', id: sec.dataset.sec, secId: sec.dataset.sec }); ctx.refresh(); KS.toast('Data view removed.'); return;
      }
      const go = e.target.closest('[data-dgo]'); if (go) goTo(go.dataset.dgo);
    });

    /* ----- the Dynamic tab: everything dynamic already in this document ----- */
    function inventory() {
      const fields = {}; page.querySelectorAll('.ks-field').forEach((c) => { (fields[c.dataset.field] = fields[c.dataset.field] || []).push(c); });
      return { fields, conds: [...page.querySelectorAll('.ks-cond')], views: [...page.querySelectorAll('.ks-dvb, .ks-dv')] };
    }
    function listHtml(q) {
      const inv = inventory(), toks = tokens(q), row = (go, ic, title, sub, n) => `<button type="button" data-dgo="${go}" class="w-full flex items-start gap-sm px-sm py-xs rounded-sm text-left hover:bg-light-surface-subtle">${icon(ic, 16, 'mt-0.5 text-light-on-surface-variant shrink-0')}<span class="min-w-0 flex-1"><span class="block text-body-md break-words">${hl(title, toks)}</span><span class="block text-label-sm text-light-on-surface-muted truncate">${esc(sub)}</span></span>${n > 1 ? `<span class="shrink-0 text-label-sm px-xs rounded-sm bg-light-info-container text-light-on-info-container">\u00D7${n}</span>` : ''}</button>`;
      const fIds = Object.keys(inv.fields).map(fieldBy).filter(Boolean).filter((f) => toks.every((t) => hay(f).includes(t)));
      const byForm = {}; fIds.forEach((f) => { (byForm[f.form] = byForm[f.form] || []).push(f); });
      const secTitle = (el) => (secOf(el) ? secOf(el).dataset.title : '');
      const conds = inv.conds.map((c, i) => ({ c, i, f: fieldBy(c.dataset.field) })).filter(({ c, f }) => f && toks.every((t) => `${f.name} ${c.dataset.val} ${compLabel(c.dataset.comp, f.type)}`.toLowerCase().includes(t)));
      const views = inv.views.map((d, i) => ({ d, i, name: d.classList.contains('ks-dvb') ? viewBy(d.dataset.dv).name : secOf(d).dataset.title })).filter((x) => toks.every((t) => x.name.toLowerCase().includes(t)));
      const open = toks.length || fIds.length <= 12;
      const hd = (ic, l, n) => `<h4 class="flex items-center gap-xs text-label-lg mt-md mb-xs">${icon(ic, 16)}${l}<span class="text-label-sm text-light-on-surface-muted">${n}</span></h4>`;
      return `${hd('data_object', 'Data fields', fIds.length)}${fIds.length ? Object.keys(byForm).sort().map((form) => `<details ${open ? 'open' : ''} class="mb-xs"><summary class="cursor-pointer px-sm py-xs text-label-md text-light-on-surface-variant hover:bg-light-surface-subtle rounded-sm">${esc(form)} <span class="text-light-on-surface-muted">(${byForm[form].length})</span></summary>${byForm[form].map((f) => row('field:' + f.id, 'data_object', f.name, `${inv.fields[f.id].map(secTitle).filter((x, i, a) => a.indexOf(x) === i).join(', ')}`, inv.fields[f.id].length)).join('')}</details>`).join('') : '<p class="text-body-sm text-light-on-surface-muted px-sm">None found.</p>'}
        ${hd('call_split', 'Conditions', conds.length)}${conds.length ? conds.map(({ c, i, f }) => row('cond:' + i, 'call_split', `${f.name} ${compLabel(c.dataset.comp, f.type)}${NO_VALUE.has(c.dataset.comp) ? '' : ' \u2018' + c.dataset.val + '\u2019'}`, `${c.classList.contains('ks-inline') ? 'Inline' : 'Paragraph'} \u00B7 ${secTitle(c)}`, 1)).join('') : '<p class="text-body-sm text-light-on-surface-muted px-sm">None found.</p>'}
        ${hd('table_chart', 'Data views', views.length)}${views.length ? views.map(({ d, i, name }) => row('view:' + i, 'table_chart', name, d.classList.contains('ks-dvb') ? `${{ table: 'Table', chart: 'Chart', both: 'Table and chart' }[d.dataset.mode]} \u00B7 ${snapBy(d.dataset.snap).label} \u00B7 ${secTitle(d)}` : `Content item \u00B7 ${secTitle(d)}`, 1)).join('') : '<p class="text-body-sm text-light-on-surface-muted px-sm">None found.</p>'}`;
    }
    function panelBody() {
      const inv = inventory(), nf = Object.values(inv.fields).reduce((a, x) => a + x.length, 0);
      return `${ctx.head('data_object', 'Dynamic content', esc(ctx.DOC.name))}
        <p class="text-body-sm text-light-on-surface-variant mb-sm">Everything in this document that fills itself from data. Choose one to go to it.</p>
        <div class="grid grid-cols-3 gap-xs mb-sm text-center">${[['Fields', nf, Object.keys(inv.fields).length + ' different'], ['Conditions', inv.conds.length, ''], ['Data views', inv.views.length, '']].map(([l, n, s]) => `<div class="rounded-sm border border-light-outline-subtle py-xs"><div class="text-title-sm">${n}</div><div class="text-label-sm text-light-on-surface-muted">${l}</div></div>`).join('')}</div>
        <label for="dxQ" class="sr-only">Search this document\u2019s dynamic content</label><input id="dxQ" type="search" value="${esc(S.dyn.q)}" placeholder="Search fields, conditions and data views" class="w-full rounded-sm border border-light-outline text-body-md mb-xs focus:border-light-primary focus:ring-0">
        <div id="dxList">${listHtml(S.dyn.q)}</div>
        <div class="flex flex-col gap-sm mt-md"><button type="button" data-xbtn="field" class="w-full inline-flex items-center justify-center gap-xs px-md py-xs rounded-sm bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-hover">${icon('add', 16)}Insert dynamic content\u2026</button></div>`;
    }
    panel.addEventListener('input', (e) => { if (e.target.id !== 'dxQ') return; S.dyn.q = e.target.value; $('panel').querySelector('#dxList').innerHTML = listHtml(S.dyn.q); });
    panel.addEventListener('click', (e) => { const b = e.target.closest('[data-xbtn]'); if (b) open({ tab: b.dataset.xbtn }); });
    function goTo(key) {
      const [kind, id] = key.split(':'), inv = inventory(); let el;
      if (kind === 'field') { const l = inv.fields[id] || []; const i = (S.dyn.cursor[id] = ((S.dyn.cursor[id] ?? -1) + 1) % l.length); el = l[i]; }
      else el = (kind === 'cond' ? inv.conds : inv.views)[+id];
      if (!el) return;
      const sec = secOf(el); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      ctx.setSel(kind === 'field' ? { kind: 'field', fid: id, el, secId: sec.dataset.sec } : kind === 'cond' ? { kind: 'cond', el, secId: sec.dataset.sec } : el.classList.contains('ks-dvb') ? { kind: 'dvb', el, secId: sec.dataset.sec } : { kind: 'dataview', id: sec.dataset.sec, secId: sec.dataset.sec });
      ctx.flashEl(el);
    }
    function refreshPanel() { if (S.panel === 'dynamic') { const q = panel.querySelector('#dxList'); if (q) q.innerHTML = listHtml(S.dyn.q); } }

    return { open, insertField, searchFields, recentFields, detect, propsBody, panelBody, evalCmp, refreshPanel, fieldBy, goTo };
  }

  const sampleDvb = () => { const v = VIEWS.find((x) => x.workbook === 'Fund performance' && x.charts.length >= 2 && /Balanced/.test(x.name)); return dvbHtml({ dv: v.id, snap: 'live', who: 0, mode: 'both', chart: v.charts[0].id }); };
  g.KSEditorDynamic = { sampleDvb, create, extendFields, evalCmp, COMP, compLabel, compsFor, NO_VALUE, TYPE_LABEL, VIEWS, WORKBOOKS, SNAPS, dvbHtml, dvbInner, chartSvg, viewBy, hash };
})(window);

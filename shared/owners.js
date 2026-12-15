/* Owners: who is responsible for a piece of content, and in what role.
   Modelled on Keystone's Owners panel:
   - an owner is a user or a group, assigned to a content item, document, package, file, image or spreadsheet
   - each owner can have an Owner type (customer-defined, or "Not set")
   - a group owner has a Group minimum: how many members must act on a task sent to the group
   - workflow reads owner types to route tasks, for example to whoever is the Approver of the content */
(function () {
  'use strict';
  const O = (window.KSO = {});

  O.ME = 'Jennifer Park';

  /* Owner types are defined by each customer. These are sample values. */
  O.TYPES = [
    { id: 'author', name: 'Author', icon: 'edit_note' },
    { id: 'sme', name: 'Subject matter expert', icon: 'psychology' },
    { id: 'reviewer', name: 'Reviewer', icon: 'rate_review' },
    { id: 'approver', name: 'Approver', icon: 'verified' },
    { id: 'compliance', name: 'Compliance', icon: 'gavel' },
  ];
  O.type = (id) => O.TYPES.find((t) => t.id === id) || null;
  O.typeName = (id) => (O.type(id) ? O.type(id).name : 'Not set');

  O.PEOPLE = [
    { name: 'Jennifer Park', username: 'jpark' },
    { name: 'Sarah Chen', username: 'schen' },
    { name: 'Michael Torres', username: 'mtorres' },
    { name: 'Priya Nair', username: 'pnair' },
  ];
  O.GROUPS = [
    { id: 'g-compliance', name: 'Compliance team', members: ['Jennifer Park', 'Priya Nair', 'Michael Torres'] },
    { id: 'g-legal', name: 'Legal reviewers', members: ['Sarah Chen', 'Priya Nair'] },
    { id: 'g-funds', name: 'Fund managers', members: ['Jennifer Park', 'Sarah Chen', 'Michael Torres'] },
  ];
  O.group = (id) => O.GROUPS.find((g) => g.id === id);
  O.isMember = (groupId, who) => !!O.group(groupId) && O.group(groupId).members.includes(who || O.ME);

  /* An assignment: { kind: 'user', name, type } or { kind: 'group', id, type, min } */
  const u = (name, type) => ({ kind: 'user', name, type });
  const g = (id, type, min) => ({ kind: 'group', id, type, min });
  O.SEED = {
    doc: [u('Jennifer Park', 'author'), u('Sarah Chen', 'reviewer')],
    about: [u('Priya Nair', 'author'), u('Michael Torres', 'approver'), g('g-legal', 'reviewer', 1)],
    overview: [u('Jennifer Park', 'author'), u('Sarah Chen', 'reviewer'), g('g-legal', 'reviewer', 2)],
    structure: [u('Michael Torres', 'author'), u('Jennifer Park', 'reviewer')],
    alloc: [u('Michael Torres', 'author'), u('Jennifer Park', 'approver')],
    feetbl: [u('Sarah Chen', 'author'), u('Michael Torres', 'sme')],
    facts: [u('Sarah Chen', 'author'), u('Michael Torres', 'sme'), u('Jennifer Park', 'approver')],
    perf: [u('Michael Torres', 'author'), u('Jennifer Park', 'approver')],
    perfdv: [u('Jennifer Park', 'author')],
    comm: [u('Sarah Chen', 'author'), u('Priya Nair', 'reviewer'), u('Michael Torres', 'approver')],
  };

  /* Does this assignment make the person an owner? Directly, or through a group they belong to. */
  O.holds = (a, who) => (a.kind === 'user' ? a.name === (who || O.ME) : O.isMember(a.id, who));
  O.myRoles = (list, who) => (list || []).filter((a) => O.holds(a, who));
  O.label = (a) => (a.kind === 'user' ? a.name : (O.group(a.id) || { name: a.id }).name);
})();

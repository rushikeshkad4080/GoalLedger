// ============================================================================
// GoalLedger — Performance & KPI Goal Management Platform
// server.js — Express backend, in-memory data store
// ============================================================================

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// ----------------------------------------------------------------------------
// Constants
// ----------------------------------------------------------------------------

const THRUST_AREAS = [
  'Revenue Growth',
  'Cost Optimization',
  'Customer Experience',
  'Operational Excellence',
  'People & Culture',
  'Innovation & Technology',
  'Compliance & Risk',
  'Sustainability',
];

const CRITICAL_THRUST_AREAS = ['Revenue Growth', 'Compliance & Risk', 'Cost Optimization'];

const UOM_TYPES = ['min', 'max', 'timeline', 'zero'];

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

const CYCLE = { id: 'FY26-CYCLE-1', label: 'FY26 Performance Cycle', year: 2026 };

const MIN_GOAL_WEIGHT = 10;
const MAX_GOALS_PER_EMPLOYEE = 8;
const TARGET_TOTAL_WEIGHT = 100;

const GOAL_STATUSES = ['Draft', 'Submitted', 'Approved', 'Returned'];

const PRIORITY_TIERS = {
  CRITICAL: { label: 'Critical', min: 75, color: '#dc2626' },
  ELEVATED: { label: 'Elevated', min: 50, color: '#d97706' },
  STANDARD: { label: 'Standard', min: 0, color: '#4f46e5' },
};

let escalationRules = {
  goalSetupDelayDays: 5,   // days a Draft sheet may sit before setup-delay escalation
  managerApprovalTimeoutDays: 3, // days a Submitted sheet may wait for manager action
};

// ----------------------------------------------------------------------------
// Seed Data — Users
// ----------------------------------------------------------------------------

const users = [
  { id: 'u1', name: 'Alex Kim', email: 'alex.kim@goalledger.io', role: 'admin', department: 'People Operations', managerId: null },
  { id: 'u2', name: 'Morgan Lee', email: 'morgan.lee@goalledger.io', role: 'manager', department: 'Sales & Revenue', managerId: 'u1' },
  { id: 'u3', name: 'Jamie Patel', email: 'jamie.patel@goalledger.io', role: 'manager', department: 'Platform Engineering', managerId: 'u1' },
  { id: 'u4', name: 'Sam Rivera', email: 'sam.rivera@goalledger.io', role: 'employee', department: 'Sales & Revenue', managerId: 'u2' },
  { id: 'u5', name: 'Riley Chen', email: 'riley.chen@goalledger.io', role: 'employee', department: 'Sales & Revenue', managerId: 'u2' },
  { id: 'u6', name: 'Casey Morgan', email: 'casey.morgan@goalledger.io', role: 'employee', department: 'Platform Engineering', managerId: 'u3' },
];

function getUser(id) { return users.find(u => u.id === id); }
function userIsManagerOf(managerId, employeeId) {
  const emp = getUser(employeeId);
  return !!emp && emp.managerId === managerId;
}

// ----------------------------------------------------------------------------
// In-memory data stores
// ----------------------------------------------------------------------------

let goalSeq = 1;
let auditSeq = 1;
let notifSeq = 1;
let escSeq = 1;

/** goals: flat array, each goal belongs to a userId and rolls up into that user's sheet */
let goals = [];

/**
 * sheets: one lifecycle record per employee per cycle.
 * status: Draft | Submitted | Approved | Returned
 */
let sheets = {}; // userId -> sheet record

/** sharedGoals: KPI templates pushed by admin/manager to multiple recipients */
let sharedGoals = []; // { id, title, description, uom, target, thrustArea, pushedBy, recipients:[userId], createdAt }

let auditLog = [];
let notificationsLog = [];
let escalationsLog = [];
let escalationFlags = new Set(); // dedupe key -> prevents duplicate escalation entries

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function nowIso() { return new Date().toISOString(); }

function initSheet(userId) {
  if (!sheets[userId]) {
    sheets[userId] = {
      userId,
      cycleId: CYCLE.id,
      status: 'Draft',
      createdAt: nowIso(),
      updatedAt: nowIso(),
      submittedAt: null,
      approvedAt: null,
      returnedAt: null,
      feedback: null,
      lastActionBy: null,
    };
  }
  return sheets[userId];
}

users.forEach(u => { if (u.role === 'employee') initSheet(u.id); });

function logAudit(actorId, targetUserId, action, notes) {
  const actor = getUser(actorId);
  auditLog.push({
    id: `A${auditSeq++}`,
    timestamp: nowIso(),
    actor: actor ? actor.name : actorId,
    actorRole: actor ? actor.role : null,
    targetUser: getUser(targetUserId) ? getUser(targetUserId).name : targetUserId,
    targetUserId,
    action,
    notes: notes || '',
  });
}

function pushNotification(channel, toUserId, subject, message, eventType) {
  const to = getUser(toUserId);
  notificationsLog.push({
    id: `N${notifSeq++}`,
    timestamp: nowIso(),
    channel, // 'Email' | 'Teams'
    to: to ? to.name : toUserId,
    toUserId,
    subject,
    message,
    eventType,
  });
}

function notifyBoth(toUserId, subject, message, eventType) {
  pushNotification('Email', toUserId, subject, message, eventType);
  pushNotification('Teams', toUserId, subject, message, eventType);
}

function daysSince(dateStr) {
  if (!dateStr) return 0;
  const diffMs = Date.now() - new Date(dateStr).getTime();
  return diffMs / (1000 * 60 * 60 * 24);
}

function employeeGoals(userId) {
  return goals.filter(g => g.userId === userId);
}

function sheetTotalWeight(userId) {
  return employeeGoals(userId).reduce((sum, g) => sum + (Number(g.weightage) || 0), 0);
}

function goalIsStructurallyComplete(g) {
  const hasCore = g.thrustArea && g.title && g.title.trim().length > 0 && g.uom && g.weightage != null;
  const hasTarget = g.uom === 'zero' ? true : (g.target !== null && g.target !== undefined && g.target !== '');
  return !!(hasCore && hasTarget);
}

/**
 * ---------------------------------------------------------------------------
 * PRIORITY RANKING ENGINE
 * ---------------------------------------------------------------------------
 * Computes a transparent, permission-scoped priority score for any *pending*
 * (Submitted) employee sheet, so a reviewer (manager or admin) can triage
 * their queue by what genuinely needs attention first. The three factors are
 * intentionally generic (time-in-queue, business-criticality-weighting,
 * data-completeness) so this works for any domain of work items, not just
 * a specific goal-setting theme.
 */
function computePriority(userId) {
  const sheet = sheets[userId];
  const sheetGoals = employeeGoals(userId);
  const totalWeight = sheetGoals.reduce((s, g) => s + (Number(g.weightage) || 0), 0);

  // Urgency (0-40): 10 pts per day waiting in the queue since submission, capped at 40
  const daysWaiting = sheet && sheet.submittedAt ? daysSince(sheet.submittedAt) : 0;
  const urgencyClamped = Math.max(0, Math.min(40, Math.round(daysWaiting * 10)));

  // Impact (0-35): weight concentrated in critical thrust areas, scaled to the 0-35 band
  const criticalWeight = sheetGoals
    .filter(g => CRITICAL_THRUST_AREAS.includes(g.thrustArea))
    .reduce((s, g) => s + (Number(g.weightage) || 0), 0);
  const impact = Math.min(35, Math.round(criticalWeight * 0.35));

  // Readiness (0-25): full 25 only if weight totals exactly 100% AND every goal is structurally complete
  const weightValid = totalWeight === TARGET_TOTAL_WEIGHT;
  const completeCount = sheetGoals.filter(goalIsStructurallyComplete).length;
  const completenessRatio = sheetGoals.length ? completeCount / sheetGoals.length : 0;
  let readiness = Math.round(completenessRatio * 15); // structural completeness worth up to 15
  readiness += weightValid ? 10 : Math.round((Math.min(totalWeight, 100) / 100) * 10); // weight validity worth up to 10
  readiness = Math.max(0, Math.min(25, readiness));

  const total = Math.max(0, Math.min(100, urgencyClamped + impact + readiness));

  let tier = 'Standard';
  if (total >= PRIORITY_TIERS.CRITICAL.min) tier = 'Critical';
  else if (total >= PRIORITY_TIERS.ELEVATED.min) tier = 'Elevated';

  return {
    urgency: urgencyClamped,
    impact,
    readiness,
    total,
    tier,
    daysWaiting: Math.round(daysWaiting * 10) / 10,
    criticalWeight,
    weightValid,
    totalWeight,
    goalCount: sheetGoals.length,
  };
}

/** Builds the full, permission-aware priority queue.
 *  viewerId determines scope: managers only see their own direct reports;
 *  admins see every pending sheet across the org (with each item tagged by
 *  its owning manager so the UI can group/filter without hardcoding a domain).
 */
function buildPriorityQueue(viewerId) {
  const viewer = getUser(viewerId);
  if (!viewer) return [];
  const pendingUsers = users.filter(u => {
    if (u.role !== 'employee') return false;
    const sheet = sheets[u.id];
    if (!sheet || sheet.status !== 'Submitted') return false;
    if (viewer.role === 'admin') return true;
    if (viewer.role === 'manager') return u.managerId === viewer.id;
    return false;
  });

  return pendingUsers.map(u => {
    const priority = computePriority(u.id);
    const sheet = sheets[u.id];
    const owningManager = getUser(u.managerId);
    return {
      userId: u.id,
      userName: u.name,
      department: u.department,
      managerId: u.managerId,
      managerName: owningManager ? owningManager.name : null,
      submittedAt: sheet.submittedAt,
      goalCount: employeeGoals(u.id).length,
      priority,
    };
  }).sort((a, b) => b.priority.total - a.priority.total);
}

// ----------------------------------------------------------------------------
// Escalation Engine (rule-based, evaluated on read so no timers are required)
// ----------------------------------------------------------------------------

function runEscalationSweep() {
  users.filter(u => u.role === 'employee').forEach(u => {
    const sheet = sheets[u.id];
    if (!sheet) return;

    // Rule 1: Goal setup delay — sheet has sat in Draft too long without being submitted
    if (sheet.status === 'Draft') {
      const ageDays = daysSince(sheet.createdAt);
      const key = `setup:${u.id}:${sheet.createdAt}`;
      if (ageDays > escalationRules.goalSetupDelayDays && !escalationFlags.has(key)) {
        escalationFlags.add(key);
        escalationsLog.push({
          id: `E${escSeq++}`,
          timestamp: nowIso(),
          type: 'Goal Setup Delay',
          severity: 'Warning',
          targetUserId: u.id,
          targetUser: u.name,
          message: `${u.name}'s goal sheet has been in Draft for ${Math.floor(ageDays)} day(s), exceeding the ${escalationRules.goalSetupDelayDays}-day setup SLA.`,
        });
        notifyBoth(u.managerId, 'SLA Escalation: Goal Setup Delay', `${u.name} has not submitted their goal sheet within the setup SLA.`, 'escalation');
      }
    }

    // Rule 2: Manager approval timeout — sheet has waited too long as Submitted
    if (sheet.status === 'Submitted') {
      const ageDays = daysSince(sheet.submittedAt);
      const key = `approval:${u.id}:${sheet.submittedAt}`;
      if (ageDays > escalationRules.managerApprovalTimeoutDays && !escalationFlags.has(key)) {
        escalationFlags.add(key);
        escalationsLog.push({
          id: `E${escSeq++}`,
          timestamp: nowIso(),
          type: 'Manager Approval Timeout',
          severity: 'Critical',
          targetUserId: u.id,
          targetUser: u.name,
          message: `${u.name}'s submission has waited ${Math.floor(ageDays)} day(s) for manager review, exceeding the ${escalationRules.managerApprovalTimeoutDays}-day approval SLA.`,
        });
        notifyBoth(u.managerId, 'SLA Escalation: Approval Timeout', `Review for ${u.name} is overdue.`, 'escalation');
      }
    }
  });
}

// ----------------------------------------------------------------------------
// Seed some illustrative goals so the app is populated on first load
// ----------------------------------------------------------------------------

function seedGoal(userId, thrustArea, title, description, uom, target, weightage, status) {
  const g = {
    id: `G${goalSeq++}`,
    userId,
    thrustArea,
    title,
    description,
    uom,
    target,
    weightage,
    status,
    sharedGoalId: null,
    achievements: {
      Q1: { actual: null, opStatus: 'Not Started', score: null, managerComment: null },
      Q2: { actual: null, opStatus: 'Not Started', score: null, managerComment: null },
      Q3: { actual: null, opStatus: 'Not Started', score: null, managerComment: null },
      Q4: { actual: null, opStatus: 'Not Started', score: null, managerComment: null },
    },
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  goals.push(g);
  return g;
}

function backdate(obj, field, days) {
  obj[field] = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

// Sam Rivera (u4) — fully submitted, high critical-area weight, waiting several days (should rank high)
seedGoal('u4', 'Revenue Growth', 'Expand enterprise pipeline', 'Grow qualified enterprise pipeline in the western region.', 'min', 2000000, 40, 'Submitted');
seedGoal('u4', 'Compliance & Risk', 'Zero contract compliance breaches', 'Maintain zero flagged compliance breaches in signed contracts.', 'zero', 0, 30, 'Submitted');
seedGoal('u4', 'Customer Experience', 'Improve renewal NPS', 'Raise renewal-stage NPS score.', 'min', 65, 30, 'Submitted');
initSheet('u4');
sheets['u4'].status = 'Submitted';
backdate(sheets['u4'], 'createdAt', 9);
backdate(sheets['u4'], 'submittedAt', 6);
sheets['u4'].updatedAt = nowIso();

// Riley Chen (u5) — submitted, lower critical weight, more recent (should rank lower than Sam)
seedGoal('u5', 'Customer Experience', 'Reduce onboarding time', 'Cut new-customer onboarding time.', 'max', 14, 40, 'Submitted');
seedGoal('u5', 'People & Culture', 'Mentor two junior reps', 'Formal mentorship of two junior sales reps.', 'timeline', '2026-11-30', 30, 'Submitted');
seedGoal('u5', 'Innovation & Technology', 'Adopt new CRM workflow', 'Fully migrate personal pipeline to the new CRM workflow.', 'timeline', '2026-09-30', 30, 'Submitted');
initSheet('u5');
sheets['u5'].status = 'Submitted';
backdate(sheets['u5'], 'createdAt', 3);
backdate(sheets['u5'], 'submittedAt', 1);
sheets['u5'].updatedAt = nowIso();

// Casey Morgan (u6) — still in Draft, incomplete weight, under a different manager
seedGoal('u6', 'Innovation & Technology', 'Ship internal tooling v2', 'Ship the v2 internal developer tooling suite.', 'min', 100, 50, 'Draft');
seedGoal('u6', 'Operational Excellence', 'Reduce build times', 'Cut CI build times org-wide.', 'max', 8, 20, 'Draft');
initSheet('u6');
backdate(sheets['u6'], 'createdAt', 2);

// Seed one prior audit + notification entry so the ledger isn't empty
logAudit('u2', 'u4', 'Sheet Submitted', 'Employee submitted goal sheet for manager review.');
notifyBoth('u2', 'New Submission Awaiting Review', 'Sam Rivera submitted their goal sheet for review.', 'submission');
logAudit('u2', 'u5', 'Sheet Submitted', 'Employee submitted goal sheet for manager review.');
notifyBoth('u2', 'New Submission Awaiting Review', 'Riley Chen submitted their goal sheet for review.', 'submission');

// ----------------------------------------------------------------------------
// Serialization
// ----------------------------------------------------------------------------

function serializeGoal(g) {
  return { ...g };
}

function serializeSheet(userId) {
  const sheet = sheets[userId];
  const sheetGoals = employeeGoals(userId).map(serializeGoal);
  const totalWeight = sheetTotalWeight(userId);
  return {
    ...sheet,
    goals: sheetGoals,
    totalWeight,
    weightValid: totalWeight === TARGET_TOTAL_WEIGHT,
  };
}

// ----------------------------------------------------------------------------
// Routes
// ----------------------------------------------------------------------------

app.get('/api/meta', (req, res) => {
  res.json({
    cycle: CYCLE,
    quarters: QUARTERS,
    thrustAreas: THRUST_AREAS,
    criticalThrustAreas: CRITICAL_THRUST_AREAS,
    uomTypes: UOM_TYPES,
    users: users.map(u => ({ ...u })),
    rules: {
      minGoalWeight: MIN_GOAL_WEIGHT,
      maxGoalsPerEmployee: MAX_GOALS_PER_EMPLOYEE,
      targetTotalWeight: TARGET_TOTAL_WEIGHT,
    },
    escalationRules,
    priorityTiers: PRIORITY_TIERS,
  });
});

app.get('/api/data', (req, res) => {
  runEscalationSweep();

  const viewerId = req.query.viewerId;
  const viewer = viewerId ? getUser(viewerId) : null;

  const allSheets = {};
  users.filter(u => u.role === 'employee').forEach(u => {
    allSheets[u.id] = serializeSheet(u.id);
  });

  let priorityQueue = [];
  if (viewer && (viewer.role === 'manager' || viewer.role === 'admin')) {
    priorityQueue = buildPriorityQueue(viewer.id);
  }

  res.json({
    sheets: allSheets,
    priorityQueue,
    sharedGoals,
    auditLog: [...auditLog].reverse(),
    notificationsLog: [...notificationsLog].reverse(),
    escalationsLog: [...escalationsLog].reverse(),
  });
});

// ---- Employee: goal sheet CRUD + submission ----------------------------------

app.use(express.static('public'));


app.post('/api/goals/update-sheet', (req, res) => {
  const { userId, action, goal, goalId } = req.body;
  const user = getUser(userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const sheet = initSheet(userId);
  if (sheet.status === 'Approved') {
    return res.status(423).json({ error: 'This sheet is Approved and locked. Ask an admin to unlock it before editing.' });
  }

  if (action === 'add') {
    const current = employeeGoals(userId);
    if (current.length >= MAX_GOALS_PER_EMPLOYEE) {
      return res.status(400).json({ error: `Maximum of ${MAX_GOALS_PER_EMPLOYEE} goals per employee reached.` });
    }
    if (!goal || !goal.thrustArea || !goal.title || !goal.uom || goal.weightage == null) {
      return res.status(400).json({ error: 'Missing required goal fields.' });
    }
    if (Number(goal.weightage) < MIN_GOAL_WEIGHT) {
      return res.status(400).json({ error: `Minimum weightage per goal is ${MIN_GOAL_WEIGHT}%.` });
    }
    const newGoal = seedGoal(userId, goal.thrustArea, goal.title, goal.description || '', goal.uom, goal.target, Number(goal.weightage), 'Draft');
    sheet.status = 'Draft';
    sheet.updatedAt = nowIso();
    logAudit(userId, userId, 'Goal Added', `Added goal "${newGoal.title}" (${newGoal.weightage}%).`);
    return res.json({ ok: true, sheet: serializeSheet(userId) });
  }

  if (action === 'edit') {
    const g = goals.find(x => x.id === goalId && x.userId === userId);
    if (!g) return res.status(404).json({ error: 'Goal not found.' });
    if (g.sharedGoalId) {
      // Recipients of shared/mandated KPIs may only adjust weightage
      if (goal.weightage != null) {
        if (Number(goal.weightage) < MIN_GOAL_WEIGHT) {
          return res.status(400).json({ error: `Minimum weightage per goal is ${MIN_GOAL_WEIGHT}%.` });
        }
        g.weightage = Number(goal.weightage);
      }
    } else {
      if (goal.thrustArea) g.thrustArea = goal.thrustArea;
      if (goal.title) g.title = goal.title;
      if (goal.description != null) g.description = goal.description;
      if (goal.uom) g.uom = goal.uom;
      if (goal.target != null) g.target = goal.target;
      if (goal.weightage != null) {
        if (Number(goal.weightage) < MIN_GOAL_WEIGHT) {
          return res.status(400).json({ error: `Minimum weightage per goal is ${MIN_GOAL_WEIGHT}%.` });
        }
        g.weightage = Number(goal.weightage);
      }
    }
    g.updatedAt = nowIso();
    sheet.updatedAt = nowIso();
    logAudit(userId, userId, 'Goal Edited', `Edited goal "${g.title}".`);
    return res.json({ ok: true, sheet: serializeSheet(userId) });
  }

  if (action === 'delete') {
    const idx = goals.findIndex(x => x.id === goalId && x.userId === userId);
    if (idx === -1) return res.status(404).json({ error: 'Goal not found.' });
    const removed = goals[idx];
    if (removed.sharedGoalId) {
      return res.status(400).json({ error: 'Shared/mandated KPIs cannot be deleted by the recipient.' });
    }
    goals.splice(idx, 1);
    sheet.updatedAt = nowIso();
    logAudit(userId, userId, 'Goal Deleted', `Deleted goal "${removed.title}".`);
    return res.json({ ok: true, sheet: serializeSheet(userId) });
  }

  if (action === 'submit') {
    const current = employeeGoals(userId);
    if (current.length === 0) {
      return res.status(400).json({ error: 'Add at least one goal before submitting.' });
    }
    const totalWeight = sheetTotalWeight(userId);
    if (totalWeight !== TARGET_TOTAL_WEIGHT) {
      return res.status(400).json({ error: `Cumulative weight must equal exactly 100% before submission (currently ${totalWeight}%).` });
    }
    const under = current.find(g => Number(g.weightage) < MIN_GOAL_WEIGHT);
    if (under) {
      return res.status(400).json({ error: `Goal "${under.title}" is below the ${MIN_GOAL_WEIGHT}% minimum weightage.` });
    }
    current.forEach(g => { g.status = 'Submitted'; g.updatedAt = nowIso(); });
    sheet.status = 'Submitted';
    sheet.submittedAt = nowIso();
    sheet.feedback = null;
    sheet.updatedAt = nowIso();
    sheet.lastActionBy = userId;
    logAudit(userId, userId, 'Sheet Submitted', 'Employee submitted goal sheet for manager review.');
    if (user.managerId) {
      notifyBoth(user.managerId, 'New Submission Awaiting Review', `${user.name} submitted their goal sheet for review.`, 'submission');
    }
    return res.json({ ok: true, sheet: serializeSheet(userId) });
  }

  return res.status(400).json({ error: 'Unknown action.' });
});

// ---- Manager: priority queue actions ------------------------------------------

function actorCanReview(actorId, employeeId) {
  const actor = getUser(actorId);
  if (!actor) return false;
  if (actor.role === 'admin') return true;
  if (actor.role === 'manager') return userIsManagerOf(actor.id, employeeId);
  return false;
}

app.post('/api/manager/approve-sheet', (req, res) => {
  const { actorId, employeeId } = req.body;
  if (!actorCanReview(actorId, employeeId)) {
    return res.status(403).json({ error: 'You do not have permission to review this sheet.' });
  }
  const sheet = sheets[employeeId];
  if (!sheet || sheet.status !== 'Submitted') {
    return res.status(400).json({ error: 'Only Submitted sheets can be approved.' });
  }
  const employee = getUser(employeeId);
  const actor = getUser(actorId);
  employeeGoals(employeeId).forEach(g => { g.status = 'Approved'; g.updatedAt = nowIso(); });
  sheet.status = 'Approved';
  sheet.approvedAt = nowIso();
  sheet.feedback = null;
  sheet.updatedAt = nowIso();
  sheet.lastActionBy = actorId;
  logAudit(actorId, employeeId, 'Sheet Approved', `${actor.name} approved and locked ${employee.name}'s goal sheet.`);
  notifyBoth(employeeId, 'Goal Sheet Approved', `Your goal sheet was approved by ${actor.name}.`, 'approval');
  res.json({ ok: true, sheet: serializeSheet(employeeId) });
});

app.post('/api/manager/return-sheet', (req, res) => {
  const { actorId, employeeId, feedback } = req.body;
  if (!actorCanReview(actorId, employeeId)) {
    return res.status(403).json({ error: 'You do not have permission to review this sheet.' });
  }
  if (!feedback || !feedback.trim()) {
    return res.status(400).json({ error: 'Feedback is required when returning a sheet for rework.' });
  }
  const sheet = sheets[employeeId];
  if (!sheet || sheet.status !== 'Submitted') {
    return res.status(400).json({ error: 'Only Submitted sheets can be returned.' });
  }
  const employee = getUser(employeeId);
  const actor = getUser(actorId);
  employeeGoals(employeeId).forEach(g => { g.status = 'Returned'; g.updatedAt = nowIso(); });
  sheet.status = 'Returned';
  sheet.returnedAt = nowIso();
  sheet.feedback = feedback.trim();
  sheet.updatedAt = nowIso();
  sheet.lastActionBy = actorId;
  logAudit(actorId, employeeId, 'Sheet Returned', `${actor.name} returned ${employee.name}'s sheet for rework: "${feedback.trim()}"`);
  notifyBoth(employeeId, 'Goal Sheet Returned for Rework', `${actor.name} returned your sheet: "${feedback.trim()}"`, 'return');
  res.json({ ok: true, sheet: serializeSheet(employeeId) });
});

// ---- Quarterly Check-ins -------------------------------------------------------

function computeScore(uom, target, achievement) {
  if (achievement === null || achievement === undefined || achievement === '') return null;
  if (uom === 'min') {
    const t = Number(target), a = Number(achievement);
    if (!t) return 0;
    return Math.min(100, Math.round((a / t) * 100));
  }
  if (uom === 'max') {
    const t = Number(target), a = Number(achievement);
    if (!a) return 0;
    return Math.min(100, Math.round((t / a) * 100));
  }
  if (uom === 'timeline') {
    if (!target || !achievement) return 0;
    return new Date(achievement) <= new Date(target) ? 100 : 0;
  }
  if (uom === 'zero') {
    return Number(achievement) === 0 ? 100 : 0;
  }
  return null;
}

app.post('/api/checkins/update-achievement', (req, res) => {
  const { actorId, goalId, quarter, actual, opStatus } = req.body;
  if (!QUARTERS.includes(quarter)) return res.status(400).json({ error: 'Invalid quarter.' });
  const g = goals.find(x => x.id === goalId);
  if (!g) return res.status(404).json({ error: 'Goal not found.' });
  const actor = getUser(actorId);
  const owner = getUser(g.userId);
  const isOwner = actorId === g.userId;
  const isAdmin = actor && actor.role === 'admin';
  const isManagerOfOwner = actor && actor.role === 'manager' && userIsManagerOf(actor.id, g.userId);
  if (!isOwner && !isAdmin && !isManagerOfOwner) {
    return res.status(403).json({ error: 'You do not have permission to update this achievement.' });
  }

  const score = computeScore(g.uom, g.target, actual);
  g.achievements[quarter].actual = actual;
  g.achievements[quarter].opStatus = opStatus || g.achievements[quarter].opStatus;
  g.achievements[quarter].score = score;
  g.updatedAt = nowIso();

  // Cross-tenant sync: if this goal originated from a shared/mandated KPI, propagate the
  // achievement to every sibling goal spawned from the same sharedGoalId.
  let syncedCount = 0;
  if (g.sharedGoalId) {
    goals.filter(x => x.sharedGoalId === g.sharedGoalId && x.id !== g.id).forEach(sib => {
      sib.achievements[quarter].actual = actual;
      sib.achievements[quarter].opStatus = opStatus || sib.achievements[quarter].opStatus;
      sib.achievements[quarter].score = computeScore(sib.uom, sib.target, actual);
      sib.updatedAt = nowIso();
      syncedCount++;
    });
  }

  logAudit(actorId, g.userId, 'Achievement Updated', `${quarter} achievement for "${g.title}" set to ${actual} (score ${score}%).${syncedCount ? ` Synced to ${syncedCount} linked sheet(s).` : ''}`);
  res.json({ ok: true, goal: serializeGoal(g), syncedCount });
});

app.post('/api/checkins/add-comment', (req, res) => {
  const { actorId, goalId, quarter, comment } = req.body;
  if (!QUARTERS.includes(quarter)) return res.status(400).json({ error: 'Invalid quarter.' });
  const g = goals.find(x => x.id === goalId);
  if (!g) return res.status(404).json({ error: 'Goal not found.' });
  const actor = getUser(actorId);
  if (!actor || (actor.role !== 'manager' && actor.role !== 'admin') || (actor.role === 'manager' && !userIsManagerOf(actor.id, g.userId))) {
    return res.status(403).json({ error: 'Only the employee\'s manager or an admin can add appraisal comments.' });
  }
  if (!comment || !comment.trim()) return res.status(400).json({ error: 'Comment cannot be empty.' });
  g.achievements[quarter].managerComment = comment.trim();
  g.updatedAt = nowIso();
  logAudit(actorId, g.userId, 'Check-in Comment Added', `${quarter} appraisal comment added on "${g.title}": "${comment.trim()}"`);
  res.json({ ok: true, goal: serializeGoal(g) });
});

// ---- Admin: overrides, shared goals, escalation config -------------------------

app.post('/api/admin/unlock-sheet', (req, res) => {
  const { actorId, employeeId, reason } = req.body;
  const actor = getUser(actorId);
  if (!actor || actor.role !== 'admin') return res.status(403).json({ error: 'Only an admin can unlock a sheet.' });
  const sheet = sheets[employeeId];
  if (!sheet) return res.status(404).json({ error: 'Sheet not found.' });
  const employee = getUser(employeeId);
  employeeGoals(employeeId).forEach(g => { g.status = 'Draft'; g.updatedAt = nowIso(); });
  sheet.status = 'Draft';
  sheet.approvedAt = null;
  sheet.returnedAt = null;
  sheet.feedback = reason ? `Admin override: ${reason}` : 'Admin override: unlocked for policy exception.';
  sheet.updatedAt = nowIso();
  sheet.lastActionBy = actorId;
  logAudit(actorId, employeeId, 'Admin Unlock Override', `${actor.name} unlocked ${employee.name}'s Approved sheet back to Draft. Reason: ${reason || 'n/a'}`);
  notifyBoth(employeeId, 'Goal Sheet Unlocked by Admin', `An administrator unlocked your goal sheet for edits.`, 'admin_unlock');
  res.json({ ok: true, sheet: serializeSheet(employeeId) });
});

app.post('/api/admin/push-shared-goal', (req, res) => {
  const { actorId, thrustArea, title, description, uom, target, weightage, recipientIds } = req.body;
  const actor = getUser(actorId);
  if (!actor || (actor.role !== 'admin' && actor.role !== 'manager')) {
    return res.status(403).json({ error: 'Only an admin or manager can push a shared KPI.' });
  }
  if (!thrustArea || !title || !uom || !recipientIds || !recipientIds.length) {
    return res.status(400).json({ error: 'Missing required fields for shared KPI.' });
  }
  const scopedRecipients = actor.role === 'manager'
    ? recipientIds.filter(id => userIsManagerOf(actor.id, id))
    : recipientIds;
  if (!scopedRecipients.length) {
    return res.status(400).json({ error: 'No valid recipients in scope for this actor.' });
  }

  const sharedId = `SG${sharedGoals.length + 1}`;
  sharedGoals.push({
    id: sharedId,
    title, description: description || '', thrustArea, uom, target,
    pushedBy: actorId,
    pushedByName: actor.name,
    recipients: scopedRecipients,
    createdAt: nowIso(),
  });

  scopedRecipients.forEach(rid => {
    const sheet = initSheet(rid);
    if (sheet.status === 'Approved') return; // do not silently inject into locked sheets
    const defaultWeight = Math.max(MIN_GOAL_WEIGHT, Number(weightage) || MIN_GOAL_WEIGHT);
    const g = seedGoal(rid, thrustArea, title, description || '', uom, target, defaultWeight, sheet.status);
    g.sharedGoalId = sharedId;
    logAudit(actorId, rid, 'Shared KPI Pushed', `${actor.name} pushed mandated KPI "${title}" to ${getUser(rid).name}.`);
    notifyBoth(rid, 'New Corporate KPI Assigned', `A new shared KPI "${title}" was assigned to your goal sheet.`, 'shared_kpi');
  });

  res.json({ ok: true, sharedGoal: sharedGoals[sharedGoals.length - 1] });
});

app.post('/api/admin/config-escalations', (req, res) => {
  const { actorId, goalSetupDelayDays, managerApprovalTimeoutDays } = req.body;
  const actor = getUser(actorId);
  if (!actor || actor.role !== 'admin') return res.status(403).json({ error: 'Only an admin can configure escalation rules.' });
  if (goalSetupDelayDays != null) escalationRules.goalSetupDelayDays = Number(goalSetupDelayDays);
  if (managerApprovalTimeoutDays != null) escalationRules.managerApprovalTimeoutDays = Number(managerApprovalTimeoutDays);
  logAudit(actorId, actorId, 'Escalation Rules Updated', `Setup delay SLA: ${escalationRules.goalSetupDelayDays}d, Approval timeout SLA: ${escalationRules.managerApprovalTimeoutDays}d.`);
  res.json({ ok: true, escalationRules });
});

const path = require('path');

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ----------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`GoalLedger API listening on http://localhost:${PORT}`);
});

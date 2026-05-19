const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let employees = [
    { id: 'EMP001', name: 'Priya Sharma', role: 'Employee', department: 'Product Engineering', email: 'priya.sharma@atomquest.co', password: 'password123', managerId: 'MGR001' },
    { id: 'EMP002', name: 'Aarav Patel', role: 'Employee', department: 'Product Engineering', email: 'aarav.patel@atomquest.co', password: 'password123', managerId: 'MGR001' },
    { id: 'EMP003', name: 'Devendra Singh', role: 'Employee', department: 'Infrastructure Engineering', email: 'devendra.singh@atomquest.co', password: 'password123', managerId: 'MGR002' },
    { id: 'EMP004', name: 'Kavita Rao', role: 'Employee', department: 'Infrastructure Engineering', email: 'kavita.rao@atomquest.co', password: 'password123', managerId: 'MGR002' },
    { id: 'MGR001', name: 'Rajesh Iyer', role: 'Manager', department: 'Product Engineering', email: 'rajesh.iyer@atomquest.co', password: 'password123', managerId: 'ADM001' },
    { id: 'MGR002', name: 'Vikram Malhotra', role: 'Manager', department: 'Infrastructure Engineering', email: 'vikram.malhotra@atomquest.co', password: 'password123', managerId: 'ADM001' },
    { id: 'ADM001', name: 'Sunita Deshmukh', role: 'Admin', department: 'Human Resources', email: 'sunita.deshmukh@atomquest.co', password: 'password123', managerId: null }
];

let goalSheets = {
    'EMP001': {
        status: 'DRAFT',
        goals: [
            { id: 'G_01', thrustArea: 'Revenue & Growth', title: 'Expand Enterprise API Subscriptions', desc: 'Secure 12 new core corporate API subscriptions with tier-1 partners', uom: 'Numeric (Min)', target: '12', actual: { Q1: '3', Q2: '5', Q3: '0', Q4: '0' }, weightage: 30, status: { Q1: 'On Track', Q2: 'On Track', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_02', thrustArea: 'Operational Excellence', title: 'Achieve Ultra-low API Latency', desc: 'Maintain p99 response times below 150ms during core hours', uom: 'Numeric (Max)', target: '150', actual: { Q1: '142', Q2: '148', Q3: '0', Q4: '0' }, weightage: 25, status: { Q1: 'Completed', Q2: 'Completed', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_03', thrustArea: 'Security & Compliance', title: 'Zero Uptime Security Breaches', desc: 'Enforce cloud guardrails to ensure zero compliance failures', uom: 'Zero-Based', target: '0', actual: { Q1: '0', Q2: '0', Q3: '0', Q4: '0' }, weightage: 25, status: { Q1: 'Completed', Q2: 'Completed', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_04', thrustArea: 'People & Culture', title: 'AWS Cloud Architecture Certifications', desc: 'Attain valid Solutions Architect certification baseline', uom: 'Timeline', target: '2026-11-30', actual: { Q1: '2026-11-20', Q2: '', Q3: '', Q4: '' }, weightage: 20, status: { Q1: 'On Track', Q2: 'Not Started', Q3: 'Not Started', Q4: 'Not Started' } }
        ],
        comments: { Q1: 'Solid initial start with structural baseline in place.', Q2: 'API performance targets completely achieved.', Q3: '', Q4: '' },
        creationDate: '2026-05-02'
    },
    'EMP002': {
        status: 'APPROVED',
        goals: [
            { id: 'G_05', thrustArea: 'Revenue & Growth', title: 'Technical Marketing Case Studies', desc: 'Co-author and publish detailed case studies with architecture validation', uom: 'Numeric (Min)', target: '5', actual: { Q1: '1', Q2: '2', Q3: '0', Q4: '0' }, weightage: 50, status: { Q1: 'On Track', Q2: 'On Track', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_06', thrustArea: 'Innovation & Product', title: 'Launch Micro-frontend Container Shell', desc: 'Release unified workspace dashboard interface for key clients', uom: 'Timeline', target: '2026-10-15', actual: { Q1: '2026-10-14', Q2: '2026-10-14', Q3: '', Q4: '' }, weightage: 50, status: { Q1: 'Completed', Q2: 'Completed', Q3: 'Not Started', Q4: 'Not Started' } }
        ],
        comments: { Q1: 'Progressing nicely on micro-frontend framework delivery.', Q2: 'Launch completed successfully within timeline parameters.', Q3: '', Q4: '' },
        creationDate: '2026-05-01'
    },
    'EMP003': {
        status: 'PENDING_APPROVAL',
        goals: [
            { id: 'G_07', thrustArea: 'Operational Excellence', title: 'Automated CI/CD Pipeline Migration', desc: 'Reduce release lead time through Jenkins-to-GitHub Actions migration', uom: 'Percent (Min)', target: '100', actual: { Q1: '40', Q2: '0', Q3: '0', Q4: '0' }, weightage: 60, status: { Q1: 'On Track', Q2: 'Not Started', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_08', thrustArea: 'Security & Compliance', title: 'Kubernetes Cloud Cost Reduction', desc: 'Implement automated node scaling policies', uom: 'Numeric (Max)', target: '500', actual: { Q1: '480', Q2: '0', Q3: '0', Q4: '0' }, weightage: 40, status: { Q1: 'On Track', Q2: 'Not Started', Q3: 'Not Started', Q4: 'Not Started' } }
        ],
        comments: { Q1: '', Q2: '', Q3: '', Q4: '' },
        creationDate: '2026-05-18'
    },
    'EMP004': {
        status: 'REWORK',
        goals: [
            { id: 'G_09', thrustArea: 'Customer Experience', title: 'Improve Incident Response Times', desc: 'Achieve average MTTR under 45 minutes for critical P1 tickets', uom: 'Numeric (Max)', target: '45', actual: { Q1: '52', Q2: '0', Q3: '0', Q4: '0' }, weightage: 100, status: { Q1: 'Not Started', Q2: 'Not Started', Q3: 'Not Started', Q4: 'Not Started' } }
        ],
        comments: { Q1: '', Q2: '', Q3: '', Q4: '' },
        creationDate: '2026-05-19'
    }
};

let auditLogs = [
    { 
        id: 'L_01', 
        timestamp: '2026-05-18 09:00:00', 
        actor: 'Sunita Deshmukh (Admin)', 
        action: 'Initialize Cycle', 
        details: 'Authorized corporate goal collection cycle for FY 2026-27.',
        metadata: { oldVal: 'NONE', newVal: 'FY 2026-27 ACTIVE' } 
    }
];

let escalations = [
    { id: 'ESC_1', employeeId: 'EMP004', employeeName: 'Kavita Rao', type: 'Goal setting submission delayed', level: 'Level 1 Escalation', status: 'ACTIVE', timestamp: '2026-05-18 09:15:00' }
];

let escalationRules = {
    submissionDays: 5,
    approvalDays: 3,
    checkInDays: 7
};

let notificationQueue = [
    {
        id: 'T_01',
        type: 'Teams',
        timestamp: '2026-05-18 09:05:00',
        recipient: 'Rajesh Iyer (Manager)',
        title: 'Goal Sheet Submitted for Review',
        details: 'Priya Sharma (EMP001) has submitted her goal sheet for approval. 100% compliant weightages validated.',
        deepLink: '#managerWorkspace?empId=EMP001',
        actorName: 'Priya Sharma'
    }
];

let emailQueue = [
    {
        id: 'E_01',
        timestamp: '2026-05-18 09:05:00',
        to: 'rajesh.iyer@atomquest.co',
        subject: 'GoalLedger Cycle Action: Goal Sheet Submitted',
        body: 'Priya Sharma (EMP001) has submitted their goal sheet for your review. Please visit the Manager Approval Dashboard to review.'
    }
];

function logAction(actor, action, details, oldVal = null, newVal = null) {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    auditLogs.unshift({
        id: 'L_' + Math.floor(Math.random() * 1000000),
        timestamp,
        actor,
        action,
        details,
        metadata: oldVal || newVal ? { oldVal: String(oldVal), newVal: String(newVal) } : null
    });
}

function pushTeamsCard(recipient, title, details, deepLink, actorName) {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    notificationQueue.unshift({
        id: 'T_' + Math.floor(Math.random() * 1000000),
        type: 'Teams',
        timestamp,
        recipient,
        title,
        details,
        deepLink,
        actorName
    });
}

function pushEmail(to, subject, body) {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    emailQueue.unshift({
        id: 'E_' + Math.floor(Math.random() * 1000000),
        timestamp,
        to,
        subject,
        body
    });
}

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Missing credentials.' });
    }

    const matchedUser = employees.find(emp => emp.email === email && emp.password === password);
    if (!matchedUser) {
        return res.status(401).json({ error: 'Incorrect email address or verification password.' });
    }

    const userProfile = {
        id: matchedUser.id,
        name: matchedUser.name,
        role: matchedUser.role,
        department: matchedUser.department,
        email: matchedUser.email,
        managerId: matchedUser.managerId
    };

    logAction(`${userProfile.name} (${userProfile.role})`, 'User Logged In', 'User successfully authenticated session.');
    res.json({ message: 'Authentication successful.', user: userProfile });
});

app.get('/api/employees', (req, res) => {
    res.json(employees.map(emp => {
        const { password, ...rest } = emp;
        return rest;
    }));
});

app.get('/api/goalsheet/:empId', (req, res) => {
    const empId = req.params.empId;
    if (!goalSheets[empId]) {
        goalSheets[empId] = { status: 'DRAFT', goals: [], comments: {}, creationDate: new Date().toISOString().split('T')[0] };
    }
    res.json(goalSheets[empId]);
});

app.post('/api/ai/evaluate-goal', (req, res) => {
    const { title, desc, target, uom } = req.body;
    if (!title) {
        return res.status(400).json({ error: 'Goal title required to evaluate.' });
    }

    let score = 30; // base score
    let feedback = [];

    // Specificity Check
    const actionableVerbs = ['reduce', 'increase', 'improve', 'expand', 'minimize', 'launch', 'deliver', 'achieve', 'optimize', 'implement', 'automate'];
    const lowerTitle = title.toLowerCase();
    const hasVerb = actionableVerbs.some(v => lowerTitle.includes(v));
    if (hasVerb) {
        score += 20;
        feedback.push("✓ Actionable verb detected in target scope.");
    } else {
        feedback.push("⚠ Needs an actionable starting verb (e.g. 'Automate', 'Deploy', 'Achieve').");
    }

    // Measurability Check
    const hasNumbers = /\d+/.test(title) || /\d+/.test(String(target));
    if (hasNumbers && uom !== 'Zero-Based') {
        score += 25;
        feedback.push("✓ Measurable parameters/metrics cleanly integrated.");
    } else if (uom === 'Zero-Based') {
        score += 25;
        feedback.push("✓ Safety / compliance incident-based goal.");
    } else {
        feedback.push("⚠ Lacks numeric metric scopes or values inside the title.");
    }

    // Achievable / Description Check
    if (desc && desc.length > 15) {
        score += 15;
        feedback.push("✓ Implementation steps described inside description field.");
    } else {
        feedback.push("⚠ Description is too short; explain your action plan.");
    }

    // Time-Bound Check
    if (uom === 'Timeline' || /\d{4}/.test(String(target)) || lowerTitle.includes('by') || lowerTitle.includes('quarter') || lowerTitle.includes('q1') || lowerTitle.includes('q2') || lowerTitle.includes('q3') || lowerTitle.includes('q4')) {
        score += 10;
        feedback.push("✓ Clear timeline constraints established.");
    } else {
        feedback.push("⚠ Ensure timeline constraints are established in UoM or metrics description.");
    }

    res.json({ score: Math.min(100, score), feedback });
});

app.post('/api/goalsheet/:empId/goal', (req, res) => {
    const empId = req.params.empId;
    const { thrustArea, title, desc, uom, target, weightage } = req.body;

    const sheet = goalSheets[empId] || { status: 'DRAFT', goals: [], comments: {}, creationDate: new Date().toISOString().split('T')[0] };

    if (sheet.status === 'APPROVED' || sheet.status === 'PENDING_APPROVAL') {
        return res.status(403).json({ error: 'Goal sheet is locked and cannot be edited.' });
    }

    if (sheet.goals.length >= 8) {
        return res.status(400).json({ error: 'Corporate Rule Validation: Maximum of 8 goals allowed per employee.' });
    }

    const parsedWeight = parseInt(weightage, 10);
    if (isNaN(parsedWeight) || parsedWeight < 10) {
        return res.status(400).json({ error: 'Corporate Rule Validation: Individual goals require a minimum of 10% weightage.' });
    }

    const currentWeightSum = sheet.goals.reduce((sum, g) => sum + g.weightage, 0);
    if (currentWeightSum + parsedWeight > 100) {
        return res.status(400).json({ error: `Corporate Rule Validation: Adding this goal (${parsedWeight}%) exceeds maximum 100% threshold limit.` });
    }

    const newGoal = {
        id: 'G_' + Math.floor(Math.random() * 1000000),
        thrustArea,
        title,
        desc: desc || '',
        uom,
        target: String(target),
        actual: { Q1: '', Q2: '', Q3: '', Q4: '' },
        weightage: parsedWeight,
        status: { Q1: 'Not Started', Q2: 'Not Started', Q3: 'Not Started', Q4: 'Not Started' }
    };

    sheet.goals.push(newGoal);
    goalSheets[empId] = sheet;

    res.json({ message: 'Goal added successfully to draft.', sheet });
});

app.delete('/api/goalsheet/:empId/goal/:goalId', (req, res) => {
    const { empId, goalId } = req.params;
    const sheet = goalSheets[empId];
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });

    if (sheet.status === 'APPROVED' || sheet.status === 'PENDING_APPROVAL') {
        return res.status(403).json({ error: 'Goal sheet is locked and cannot be edited.' });
    }

    sheet.goals = sheet.goals.filter(g => g.id !== goalId);
    res.json({ message: 'Goal deleted successfully.', sheet });
});

app.post('/api/goalsheet/:empId/submit', (req, res) => {
    const empId = req.params.empId;
    const sheet = goalSheets[empId];
    if (!sheet || sheet.goals.length === 0) {
        return res.status(400).json({ error: 'Cannot submit an empty goal sheet.' });
    }

    const totalWeight = sheet.goals.reduce((sum, g) => sum + g.weightage, 0);
    if (totalWeight !== 100) {
        return res.status(400).json({ error: `Corporate Rule Validation: Total weightage sum must equal exactly 100% (Current sum: ${totalWeight}%).` });
    }

    sheet.status = 'PENDING_APPROVAL';
    
    const empName = employees.find(e => e.id === empId)?.name || empId;
    const mgrId = employees.find(e => e.id === empId)?.managerId;
    const mgrName = employees.find(e => e.id === mgrId)?.name || 'Manager';
    const mgrEmail = employees.find(e => e.id === mgrId)?.email || 'manager@atomquest.co';

    logAction(`${empName} (Employee)`, 'Submit Goal Sheet', 'Submitted goal sheet with 100% compliant weightages for L1 review.', 'DRAFT', 'PENDING_APPROVAL');
    pushTeamsCard(`${mgrName} (Manager)`, 'Goal Sheet Pending Review', `${empName} (EMP) has locked and submitted their Goal Sheet. Enforced checks validated successfully.`, `#managerWorkspace?empId=${empId}`, empName);
    pushEmail(mgrEmail, `GoalLedger Reminder: Subordinate Goal Sheet Pending Review`, `Hello ${mgrName},\n\nYour team member ${empName} has finalized and submitted their goals sheet for alignment sign-off. Please complete inline edits or approval validations as required.`);

    res.json({ message: 'Goal sheet submitted to Manager.', sheet });
});

app.post('/api/goalsheet/:empId/review', (req, res) => {
    const empId = req.params.empId;
    const { managerId, action, goalsOverride } = req.body; 
    const sheet = goalSheets[empId];

    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });

    let overrideLogDetails = [];
    if (goalsOverride && Array.isArray(goalsOverride)) {
        sheet.goals = sheet.goals.map(g => {
            const override = goalsOverride.find(o => o.id === g.id);
            if (override) {
                if (g.weightage !== override.weightage || g.target !== override.target) {
                    overrideLogDetails.push(`${g.title} (Weight: ${g.weightage}% ➜ ${override.weightage}%, Target: ${g.target} ➜ ${override.target})`);
                }
                return {
                    ...g,
                    target: String(override.target),
                    weightage: parseInt(override.weightage, 10)
                };
            }
            return g;
        });
    }

    if (action === 'APPROVED') {
        const totalWeight = sheet.goals.reduce((sum, g) => sum + g.weightage, 0);
        if (totalWeight !== 100) {
            return res.status(400).json({ error: `Cannot Approve: Adjusted weightage values sum to ${totalWeight}%, but must equal exactly 100%.` });
        }
    }

    const oldStatus = sheet.status;
    sheet.status = action;
    
    const emp = employees.find(e => e.id === empId);
    const mgr = employees.find(e => e.id === managerId);
    
    logAction(
        `${mgr.name} (Manager)`, 
        `Manager Decision: ${action}`, 
        `Marked goal sheet state for employee ${emp.name} as ${action}. Overrides logged: ${overrideLogDetails.join(', ') || 'None'}`,
        oldStatus,
        action
    );
    
    pushEmail(emp.email, `GoalLedger Notification: Goal Sheet ${action}`, `Hello ${emp.name},\n\nYour L1 Manager (${mgr.name}) has processed your goal review sheets and set the state as ${action}. Please consult your dashboard console details.`);
    
    res.json({ message: `Goal sheet status updated to ${action}.`, sheet });
});

app.put('/api/goalsheet/:empId/quarterly-update', (req, res) => {
    const empId = req.params.empId;
    const { quarter, goalId, actualValue, statusState } = req.body;
    const sheet = goalSheets[empId];

    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });
    if (sheet.status !== 'APPROVED') {
        return res.status(403).json({ error: 'Cannot update progress. Goals are not approved and locked.' });
    }

    const targetGoal = sheet.goals.find(g => g.id === goalId);
    if (!targetGoal) return res.status(404).json({ error: 'Goal metric not found.' });

    const oldActual = targetGoal.actual[quarter];
    const oldStatus = targetGoal.status[quarter];

    targetGoal.actual[quarter] = String(actualValue);
    targetGoal.status[quarter] = statusState;

    const empName = employees.find(e => e.id === empId)?.name || empId;
    logAction(
        `${empName} (Employee)`, 
        `Quarterly Progress Update: ${quarter}`, 
        `Updated achievement actual metrics on "${targetGoal.title}" to ${actualValue} (${statusState}).`,
        `Actual: ${oldActual}, Status: ${oldStatus}`,
        `Actual: ${actualValue}, Status: ${statusState}`
    );

    res.json({ message: `Successfully updated ${quarter} actual achievement tracking.`, sheet });
});

app.post('/api/goalsheet/:empId/comment', (req, res) => {
    const empId = req.params.empId;
    const { quarter, author, text } = req.body;
    const sheet = goalSheets[empId];

    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });

    sheet.comments[quarter] = text;
    logAction(author, `Log Quarterly Feedback`, `Wrote review commentary feedback for ${empId} during ${quarter} cycle.`, 'NONE', text);
    res.json({ message: 'Quarterly review comments registered.', sheet });
});

app.post('/api/admin/broadcast', (req, res) => {
    const { actor, thrustArea, title, desc, uom, target, weightage } = req.body;

    employees.forEach(emp => {
        if (emp.role === 'Employee') {
            const sheet = goalSheets[emp.id] || { status: 'DRAFT', goals: [], comments: {}, creationDate: new Date().toISOString().split('T')[0] };
            
            if (sheet.goals.length < 8) {
                const completeSharedGoal = {
                    id: 'SHARED_' + Math.floor(Math.random() * 1000000),
                    thrustArea,
                    title,
                    desc,
                    uom,
                    target: String(target),
                    actual: { Q1: '', Q2: '', Q3: '', Q4: '' },
                    weightage: parseInt(weightage, 10),
                    isShared: true,
                    status: { Q1: 'Not Started', Q2: 'Not Started', Q3: 'Not Started', Q4: 'Not Started' }
                };
                sheet.goals.push(completeSharedGoal);
                goalSheets[emp.id] = sheet;
            }
        }
    });

    logAction(actor, 'Shared KPI Push', `Broadcasted global task target "${title}" directly to all active sheets.`, 'NONE', title);
    res.json({ message: 'KPI broadcast completed successfully.' });
});

app.post('/api/admin/unlock', (req, res) => {
    const { actor, targetEmpId, reason } = req.body;
    const sheet = goalSheets[targetEmpId];

    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });

    const oldStatus = sheet.status;
    sheet.status = 'DRAFT';
    logAction(actor, 'Exception Overrides Force Unlock', `Overrode lock on employee sheet ${targetEmpId}. HR Justification: "${reason}". Status reverted to DRAFT.`, oldStatus, 'DRAFT');
    res.json({ message: 'Goal sheet successfully unlocked and reverted to DRAFT.', sheet });
});

app.put('/api/admin/update-hierarchy', (req, res) => {
    const { employeeId, managerId } = req.body;
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) return res.status(404).json({ error: 'Employee record not found.' });
    
    const oldMgrId = employee.managerId;
    employee.managerId = managerId;
    logAction('Sunita Deshmukh (Admin)', 'Modify Hierarchy', `Reassigned employee ${employee.name} (${employeeId}) reporting line directly to manager ${managerId}.`, oldMgrId, managerId);
    res.json({ message: 'Hierarchy updated successfully.', employees: employees.map(({password, ...rest}) => rest) });
});

app.post('/api/admin/add-employee', (req, res) => {
    const { name, email, role, department, managerId } = req.body;
    if (!name || !email || !role || !department) {
        return res.status(400).json({ error: 'Missing required parameters.' });
    }

    if (employees.some(emp => emp.email.toLowerCase() === email.toLowerCase())) {
        return res.status(400).json({ error: 'An employee with this email already exists.' });
    }

    const newId = 'EMP' + String(employees.length + 1).padStart(3, '0');
    const newEmployee = {
        id: newId,
        name,
        role: role || 'Employee',
        department,
        email: email.toLowerCase(),
        password: 'password123',
        managerId: managerId || null
    };

    employees.push(newEmployee);

    goalSheets[newId] = {
        status: 'DRAFT',
        goals: [],
        comments: { Q1: '', Q2: '', Q3: '', Q4: '' },
        creationDate: new Date().toISOString().split('T')[0]
    };

    logAction('System', 'Add Employee Profile', `Registered new profile node: ${name} (${newId}) reporting to ${managerId || 'Direct-Report'}`);
    res.json({ message: 'Employee successfully registered.', employees: employees.map(({password, ...rest}) => rest) });
});

app.post('/api/admin/trigger-escalations', (req, res) => {
    let triggeredCount = 0;
    const limit = escalationRules.submissionDays; 
    
    employees.forEach(emp => {
        if (emp.role === 'Employee') {
            const sheet = goalSheets[emp.id];
            
            if (!sheet || sheet.goals.length === 0 || sheet.status === 'DRAFT') {
                const alreadyEscalated = escalations.find(e => e.employeeId === emp.id && e.status === 'ACTIVE');
                if (!alreadyEscalated) {
                    const id = 'ESC_' + Math.floor(Math.random() * 1000000);
                    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
                    escalations.unshift({
                        id,
                        employeeId: emp.id,
                        employeeName: emp.name,
                        type: `Goal Setting Phase outstanding (>${limit} days)`,
                        level: 'Level 1 Escalation',
                        status: 'ACTIVE',
                        timestamp
                    });
                    
                    const mgr = employees.find(e => e.id === emp.managerId);
                    pushTeamsCard('HR Department', 'Rule Violation Escalation Triggered', `Rule Engine Warning: ${emp.name} (EMP) goal configuration timeline is delayed. Triggered L1 Escalation protocol.`, '#adminWorkspace', emp.name);
                    pushEmail(emp.email, 'ACTION REQUIRED: GoalLedger Target Setting Escalation Notification', `Dear ${emp.name},\n\nOur compliance engines detected that your active cycle targets have not been submitted within regulatory boundaries. Escalation Level 1 has been issued to HR.`);
                    triggeredCount++;
                }
            }
        }
    });
    
    res.json({ message: `Evaluation complete. Triggered ${triggeredCount} active escalation protocols.`, escalations });
});

app.put('/api/admin/escalation-rules', (req, res) => {
    const { submissionDays, approvalDays, checkInDays } = req.body;
    escalationRules.submissionDays = parseInt(submissionDays, 10) || escalationRules.submissionDays;
    escalationRules.approvalDays = parseInt(approvalDays, 10) || escalationRules.approvalDays;
    escalationRules.checkInDays = parseInt(checkInDays, 10) || escalationRules.checkInDays;
    
    logAction('Sunita Deshmukh (Admin)', 'Configure Rules', `Updated escalation delay limits. Submission threshold set to ${escalationRules.submissionDays} days.`);
    res.json({ message: 'Escalation parameters configuration applied successfully.', escalationRules });
});

app.get('/api/admin/audit-logs', (req, res) => {
    res.json(auditLogs);
});

app.get('/api/admin/escalations', (req, res) => {
    res.json(escalations);
});

app.get('/api/admin/escalation-rules', (req, res) => {
    res.json(escalationRules);
});

app.get('/api/admin/notifications', (req, res) => {
    res.json(notificationQueue);
});

app.get('/api/admin/emails', (req, res) => {
    res.json(emailQueue);
});

app.get('/api/analytics/stats', (req, res) => {
    let totalEmployees = 0;
    let pendings = 0;
    let approved = 0;
    let reworks = 0;
    let drafts = 0;

    employees.forEach(emp => {
        if (emp.role === 'Employee') {
            totalEmployees++;
            const sheet = goalSheets[emp.id];
            if (sheet) {
                if (sheet.status === 'PENDING_APPROVAL') pendings++;
                else if (sheet.status === 'APPROVED') approved++;
                else if (sheet.status === 'REWORK') reworks++;
                else drafts++;
            } else {
                drafts++;
            }
        }
    });

    const percentage = totalEmployees > 0 ? Math.round((approved / totalEmployees) * 100) : 0;
    res.json({ totalEmployees, pendings, approved, reworks, drafts, percentage });
});

app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(` GOALLEDGER Performance Portal Backend running on Port ${PORT}`);
    console.log(` Local host URL ready: http://localhost:${PORT}`);
    console.log(`=======================================================`);
});
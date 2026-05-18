const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const employees = [
    { id: 'EMP001', name: 'Priya Sharma', role: 'Employee', department: 'Product Engineering', email: 'priya.sharma@atomquest.co', password: 'password123', managerId: 'MGR001' },
    { id: 'EMP002', name: 'Aarav Patel', role: 'Employee', department: 'Product Engineering', email: 'aarav.patel@atomquest.co', password: 'password123', managerId: 'MGR001' },
    { id: 'MGR001', name: 'Rajesh Iyer', role: 'Manager', department: 'Product Engineering', email: 'rajesh.iyer@atomquest.co', password: 'password123', managerId: 'ADM001' },
    { id: 'ADM001', name: 'Sunita Deshmukh', role: 'Admin', department: 'Human Resources', email: 'sunita.deshmukh@atomquest.co', password: 'password123', managerId: null }
];

const goalSheets = {
    'EMP001': {
        status: 'DRAFT', // DRAFT, PENDING_APPROVAL, APPROVED, REWORK
        goals: [
            { id: 'G_01', thrustArea: 'Revenue & Growth', title: 'Expand Enterprise API Subscriptions', desc: 'Secure 12 new core corporate API subscriptions with tier-1 partners', uom: 'Numeric (Min)', target: '12', actual: { Q1: '3', Q2: '5', Q3: '0', Q4: '0' }, weightage: 30, status: { Q1: 'On Track', Q2: 'On Track', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_02', thrustArea: 'Operational Excellence', title: 'Achieve Ultra-low API Latency', desc: 'Maintain p99 response times below 150ms during core hours', uom: 'Numeric (Max)', target: '150', actual: { Q1: '142', Q2: '148', Q3: '0', Q4: '0' }, weightage: 25, status: { Q1: 'Completed', Q2: 'Completed', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_03', thrustArea: 'Security & Compliance', title: 'Zero Uptime Security Breaches', desc: 'Enforce cloud guardrails to ensure zero compliance failures', uom: 'Zero-Based', target: '0', actual: { Q1: '0', Q2: '0', Q3: '0', Q4: '0' }, weightage: 25, status: { Q1: 'Completed', Q2: 'Completed', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_04', thrustArea: 'People & Culture', title: 'AWS Cloud Architecture Certifications', desc: 'Attain valid Solutions Architect certification baseline', uom: 'Timeline', target: '2026-11-30', actual: { Q1: '2026-11-20', Q2: '', Q3: '', Q4: '' }, weightage: 20, status: { Q1: 'On Track', Q2: 'Not Started', Q3: 'Not Started', Q4: 'Not Started' } }
        ],
        comments: { Q1: 'Solid initial start with structural baseline in place.', Q2: 'API performance targets completely achieved.', Q3: '', Q4: '' }
    },
    'EMP002': {
        status: 'APPROVED',
        goals: [
            { id: 'G_05', thrustArea: 'Revenue & Growth', title: 'Technical Marketing Case Studies', desc: 'Co-author and publish detailed case studies with architecture validation', uom: 'Numeric (Min)', target: '5', actual: { Q1: '1', Q2: '2', Q3: '0', Q4: '0' }, weightage: 50, status: { Q1: 'On Track', Q2: 'On Track', Q3: 'Not Started', Q4: 'Not Started' } },
            { id: 'G_06', thrustArea: 'Innovation & Product', title: 'Launch Micro-frontend Container Shell', desc: 'Release unified workspace dashboard interface for key clients', uom: 'Timeline', target: '2026-10-15', actual: { Q1: '2026-10-14', Q2: '2026-10-14', Q3: '', Q4: '' }, weightage: 50, status: { Q1: 'Completed', Q2: 'Completed', Q3: 'Not Started', Q4: 'Not Started' } }
        ],
        comments: { Q1: 'Progressing nicely on micro-frontend framework delivery.', Q2: 'Launch completed successfully within timeline parameters.', Q3: '', Q4: '' }
    }
};

const auditLogs = [
    { id: 'L_01', timestamp: '2026-05-18 09:00:00', actor: 'Sunita Deshmukh (Admin)', action: 'Initialize Cycle', details: 'Authorized corporate goal collection cycle for FY 2026-27.' }
];

const escalations = [
    { id: 'ESC_1', employeeName: 'Aarav Patel', type: 'Q1 Manager Review Pending', level: 'Level 1 Escalation', status: 'ACTIVE' }
];

function calculateScore(uom, target, actual) {
    if (actual === undefined || actual === null || actual === '') return 0;

    if (uom === 'Zero-Based') {
        const actualNum = parseFloat(actual);
        return actualNum === 0 ? 100 : 0;
    }

    if (uom === 'Timeline') {
        if (!target || !actual) return 0;
        try {
            const targetDate = new Date(target).getTime();
            const actualDate = new Date(actual).getTime();
            if (isNaN(targetDate) || isNaN(actualDate)) return 0;
            return actualDate <= targetDate ? 100 : 0;
        } catch (e) {
            return 0;
        }
    }

    const targetNum = parseFloat(target);
    const actualNum = parseFloat(actual);

    if (isNaN(targetNum) || isNaN(actualNum)) return 0;

    if (uom === 'Numeric (Min)' || uom === 'Percent (Min)') {
        if (targetNum <= 0) return 0;
        const computed = (actualNum / targetNum) * 100;
        return Math.min(150, Math.max(0, Math.round(computed)));
    }

    if (uom === 'Numeric (Max)' || uom === 'Percent (Max)') {
        if (actualNum <= 0) return 0;
        const computed = (targetNum / actualNum) * 100;
        return Math.min(150, Math.max(0, Math.round(computed)));
    }

    return 0;
}

function logAction(actor, action, details) {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    auditLogs.unshift({
        id: 'L_' + Math.floor(Math.random() * 1000000),
        timestamp,
        actor,
        action,
        details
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
        goalSheets[empId] = { status: 'DRAFT', goals: [], comments: {} };
    }
    res.json(goalSheets[empId]);
});

app.post('/api/goalsheet/:empId/goal', (req, res) => {
    const empId = req.params.empId;
    const { thrustArea, title, desc, uom, target, weightage } = req.body;

    const sheet = goalSheets[empId] || { status: 'DRAFT', goals: [], comments: {} };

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
    logAction(`${empId} (Employee)`, 'Submit Goal Sheet', 'Submitted goal sheet with 100% compliant weightages for L1 review.');
    res.json({ message: 'Goal sheet submitted to Manager.', sheet });
});

app.post('/api/goalsheet/:empId/review', (req, res) => {
    const empId = req.params.empId;
    const { managerId, action, goalsOverride } = req.body; // action: 'APPROVED' or 'REWORK'
    const sheet = goalSheets[empId];

    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });

    if (goalsOverride && Array.isArray(goalsOverride)) {
        sheet.goals = sheet.goals.map(g => {
            const override = goalsOverride.find(o => o.id === g.id);
            if (override) {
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

    sheet.status = action;
    logAction(`${managerId} (Manager)`, `Manager Decision: ${action}`, `Marked goal sheet state for employee ${empId} as ${action}.`);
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

    targetGoal.actual[quarter] = String(actualValue);
    targetGoal.status[quarter] = statusState;

    res.json({ message: `Successfully updated ${quarter} actual achievement tracking.`, sheet });
});

app.post('/api/goalsheet/:empId/comment', (req, res) => {
    const empId = req.params.empId;
    const { quarter, author, text } = req.body;
    const sheet = goalSheets[empId];

    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });

    sheet.comments[quarter] = text;
    logAction(author, `Log Quarterly Feedback`, `Wrote review commentary feedback for ${empId} during ${quarter} cycle.`);
    res.json({ message: 'Quarterly review comments registered.', sheet });
});

app.post('/api/admin/broadcast', (req, res) => {
    const { actor, thrustArea, title, desc, uom, target, weightage } = req.body;

    employees.forEach(emp => {
        if (emp.role === 'Employee') {
            const sheet = goalSheets[emp.id] || { status: 'DRAFT', goals: [], comments: {} };
            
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

    logAction(actor, 'Shared KPI Push', `Broadcasted global task target "${title}" directly to all active sheets.`);
    res.json({ message: 'KPI broadcast completed successfully.' });
});

app.post('/api/admin/unlock', (req, res) => {
    const { actor, targetEmpId, reason } = req.body;
    const sheet = goalSheets[targetEmpId];

    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found.' });

    sheet.status = 'DRAFT';
    logAction(actor, 'Exception Overrides Force Unlock', `Overrode lock on employee sheet ${targetEmpId}. HR Justification: "${reason}". Status reverted to DRAFT.`);
    res.json({ message: 'Goal sheet successfully unlocked and reverted to DRAFT.', sheet });
});

app.get('/api/admin/audit-logs', (req, res) => {
    res.json(auditLogs);
});

app.get('/api/admin/escalations', (req, res) => {
    res.json(escalations);
});

app.get('/api/analytics/stats', (req, res) => {
    let totalEmployees = 0;
    let pendings = 0;
    let approved = 0;

    employees.forEach(emp => {
        if (emp.role === 'Employee') {
            totalEmployees++;
            const sheet = goalSheets[emp.id];
            if (sheet) {
                if (sheet.status === 'PENDING_APPROVAL') pendings++;
                if (sheet.status === 'APPROVED') approved++;
            }
        }
    });

    const percentage = totalEmployees > 0 ? Math.round((approved / totalEmployees) * 100) : 0;
    res.json({ totalEmployees, pendings, approved, percentage });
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
# PayRoll Pro: System Architecture Blueprint

## 1. Payroll Cycle State Machine

The life cycle of a payroll period is governed by a strict state machine to ensure compliance, atomicity, and financial integrity.

### States & Transitions

| State | Description | Allowed Actions | Exit Criteria (Transition) |
| :--- | :--- | :--- | :--- |
| **DRAFT** | Initial setup phase. Data is being aggregated. | Edit adjustments, add/remove employees, sync attendance. | Transition to **REVIEW** when the period is "Locked for Changes". |
| **REVIEW** | Automated validation phase. System runs consistency checks. | View alerts, resolve warnings, manually flag discrepancies. | Transition to **APPROVAL_PENDING** when all "Hard Blockers" are resolved. |
| **APPROVAL_PENDING** | Formal workflow phase. Higher-level management review. | View summary, download reports, reject back to Draft. | Transition to **APPROVED** upon digital signature from Finance Director. |
| **APPROVED** | Finalized and ready for disbursement. | Generate ACH/Bank files, view final numbers. | Transaction to **PROCESSING** when the bank file is transmitted. |
| **PROCESSING** | Funds are in transit. | Monitor transaction status. | Transition to **PAID** once reconciliation is confirmed. |
| **PAID** | Transaction complete. | View payslips, generate tax reports. | Transition to **CLOSED** after end-of-month reconciliation. |
| **CLOSED** | Historical record. Immutable. | Read-only access. | None. |

### Locking & Rollback Logic
*   **System Lock**: Once state moves to **APPROVAL_PENDING**, all employee master data (Salaray, Bank Info) is "Snapshotted". Changes in the Team module will NOT affect the current cycle.
*   **Rollback**: A cycle can be moved back to **DRAFT** from **REVIEW** or **APPROVAL_PENDING**, but it generates an audit log entry. Once **APPROVED**, rollback is restricted to "Emergency Admin Override".

---

## 2. Validation & Anti-Error Rules System

### A. Hard Blockers (System Stop)
*   **Missing Financial Identity**: Employee in cycle has no IBAN/Bank Account.
*   **Cycle Out of balance**: Total deductions exceed Gross pay (Negative Net).
*   **Duplicate Identity**: Two employees share the same Tax ID.
*   **Orphaned Adjustments**: Bonus assigned to a terminated or inactive employee.

### B. Soft Warnings (Acknowledgment Required)
*   **Salary Variance**: >15% change in net pay compared to the previous period.
*   **Missing Attendance**: Partial days found for a salaried employee.
*   **Tenure Anomaly**: Employee joined < 5 days before cycle end.

### C. Informational Alerts (Visibility)
*   **Birthday/Anniversary**: Impact on tenure-based bonuses.
*   **Tax Bracket Shift**: System automatically adjusted rate based on year-to-date earnings.

---

## 3. Employee → Payroll Dependency Model

### Data Propagation Rules
*   **Trigger Events**: Changes to `BaseSalary`, `TaxClass`, or `Department` in the Team module trigger an immediate **Recalculation Pending** flag on the Active Draft cycle.
*   **Mid-Cycle Updates**: If an employee's salary is changed mid-cycle, the system prompts for "Effective Date". If the date falls within the current cycle, a "Pro-rata" adjustment is automatically calculated.
*   **Snapshotting**: To prevent "Retroactive Corruption", every Approved cycle stores a static copy of the employee's financial fields. Updating an employee's email today does not change their recorded email in a cycle from 2024.

---

## 4. Key System Risks
*   **The "Orphan" Risk**: An employee is terminated in the Team module but remains "Active" in a Draft payroll cycle.
*   **The "Double Payment" Risk**: Overlapping pay periods if a cycle is created manually without checking existing ranges.
*   **Instruction Lag**: Changes made by the HR team after the Payroll Admin has started the **REVIEW** phase.

---

## 5. Product Design Implications (UX/UI)
1.  **State-Aware Header**: The top bar must change color/label based on the cycle state (e.g., Amber for Review, Emerald for Paid).
2.  **The "Blocker" Count**: High visibility of the number of unresolved hard blockers in the primary dashboard.
3.  **Audit Badges**: Every number changed manually must have a "Manual Edit" icon that reveals the user and reason on hover.

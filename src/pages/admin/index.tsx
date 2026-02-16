import { ActionCategory, DecisionStatus, PatientContext, RiskLevel } from "@prisma/client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/router";
import Layout from "@/components/Layout";

type RoleRecord = {
  id: string;
  name: string;
  description: string | null;
  _count?: { users: number; scopeRules: number };
};

type ActionRecord = {
  id: string;
  name: string;
  category: ActionCategory;
  riskLevel: RiskLevel;
  requiredDocumentation: string[];
  escalationContact: string;
};

type ScopeRuleRecord = {
  id: string;
  roleId: string;
  actionId: string;
  patientContext: PatientContext;
  country: string;
  state: string | null;
  decision: DecisionStatus;
  notes: string | null;
  role: { id: string; name: string };
  action: { id: string; name: string; category: ActionCategory };
};

type AuditLogRecord = {
  id: string;
  createdAt: string;
  decision: DecisionStatus;
  roleEvaluated: string;
  user: { name: string; email: string };
  action: { name: string; category: ActionCategory };
  patientContext: PatientContext;
  country: string;
  state: string | null;
};

export default function AdminPage() {
  const router = useRouter();
  const [role, setRole] = useState("");
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [scopeRules, setScopeRules] = useState<ScopeRuleRecord[]>([]);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);

  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDescription, setNewRoleDescription] = useState("");

  const [actionName, setActionName] = useState("");
  const [actionCategory, setActionCategory] = useState<ActionCategory>(ActionCategory.CLINICAL);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(RiskLevel.LOW);
  const [docFields, setDocFields] = useState("Encounter summary");
  const [escalationContact, setEscalationContact] = useState("compliance@hospital.in");

  const [ruleRoleId, setRuleRoleId] = useState("");
  const [ruleActionId, setRuleActionId] = useState("");
  const [rulePatientContext, setRulePatientContext] = useState<PatientContext>(PatientContext.INPATIENT);
  const [ruleCountry, setRuleCountry] = useState("India");
  const [ruleState, setRuleState] = useState("");
  const [ruleDecision, setRuleDecision] = useState<DecisionStatus>(DecisionStatus.ALLOWED);
  const [ruleNotes, setRuleNotes] = useState("");

  const bootstrap = async () => {
    const me = await fetch("/api/auth/me");
    if (!me.ok) {
      router.push("/");
      return;
    }
    const mePayload = await me.json();
    const userRole = mePayload.user.role;
    setRole(userRole);
    if (userRole !== "Admin") {
      return;
    }

    const [rolesRes, actionsRes, scopeRes, logsRes] = await Promise.all([
      fetch("/api/admin/roles"),
      fetch("/api/admin/actions"),
      fetch("/api/admin/scope-rules"),
      fetch("/api/admin/audit-logs")
    ]);

    setRoles((await rolesRes.json()).roles || []);
    setActions((await actionsRes.json()).actions || []);
    setScopeRules((await scopeRes.json()).scopeRules || []);
    setLogs((await logsRes.json()).logs || []);
  };

  useEffect(() => {
    bootstrap();
  }, []);

  useEffect(() => {
    if (!ruleRoleId && roles.length) {
      setRuleRoleId(roles[0].id);
    }
    if (!ruleActionId && actions.length) {
      setRuleActionId(actions[0].id);
    }
  }, [roles, actions, ruleRoleId, ruleActionId]);

  const createRole = async (event: FormEvent) => {
    event.preventDefault();
    await fetch("/api/admin/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newRoleName, description: newRoleDescription })
    });
    setNewRoleName("");
    setNewRoleDescription("");
    bootstrap();
  };

  const deleteRole = async (id: string) => {
    await fetch(`/api/admin/roles/${id}`, { method: "DELETE" });
    bootstrap();
  };

  const updateRole = async (roleRecord: RoleRecord) => {
    const updatedName = window.prompt("Updated role name", roleRecord.name);
    if (!updatedName) return;
    const updatedDescription = window.prompt(
      "Updated description",
      roleRecord.description || ""
    );

    await fetch(`/api/admin/roles/${roleRecord.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: updatedName,
        description: updatedDescription || undefined
      })
    });
    bootstrap();
  };

  const createAction = async (event: FormEvent) => {
    event.preventDefault();
    await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: actionName,
        category: actionCategory,
        riskLevel,
        requiredDocumentation: docFields.split(",").map((item) => item.trim()).filter(Boolean),
        escalationContact
      })
    });

    setActionName("");
    bootstrap();
  };

  const updateEscalation = async (action: ActionRecord) => {
    const value = window.prompt("New escalation contact", action.escalationContact);
    if (!value) return;

    await fetch(`/api/admin/actions/${action.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: action.name,
        category: action.category,
        riskLevel: action.riskLevel,
        requiredDocumentation: action.requiredDocumentation,
        escalationContact: value
      })
    });

    bootstrap();
  };

  const deleteAction = async (id: string) => {
    await fetch(`/api/admin/actions/${id}`, { method: "DELETE" });
    bootstrap();
  };

  const createScopeRule = async (event: FormEvent) => {
    event.preventDefault();
    await fetch("/api/admin/scope-rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roleId: ruleRoleId,
        actionId: ruleActionId,
        patientContext: rulePatientContext,
        country: ruleCountry,
        state: ruleState || undefined,
        decision: ruleDecision,
        notes: ruleNotes || undefined
      })
    });
    bootstrap();
  };

  const updateRuleDecision = async (rule: ScopeRuleRecord, decision: DecisionStatus) => {
    await fetch(`/api/admin/scope-rules/${rule.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roleId: rule.roleId,
        actionId: rule.actionId,
        patientContext: rule.patientContext,
        country: rule.country,
        state: rule.state || undefined,
        decision,
        notes: rule.notes || undefined
      })
    });
    bootstrap();
  };

  const deleteScopeRule = async (id: string) => {
    await fetch(`/api/admin/scope-rules/${id}`, { method: "DELETE" });
    bootstrap();
  };

  if (role && role !== "Admin") {
    return (
      <Layout roleName={role}>
        <section className="card">
          <h2>Admin Access Required</h2>
          <p>You are authenticated, but only Admin users can access this dashboard.</p>
        </section>
      </Layout>
    );
  }

  return (
    <Layout roleName={role}>
      <section className="card">
        <h2>Role Management</h2>
        <form className="inline-form" onSubmit={createRole}>
          <input
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            placeholder="Role name"
            required
          />
          <input
            value={newRoleDescription}
            onChange={(e) => setNewRoleDescription(e.target.value)}
            placeholder="Description"
          />
          <button type="submit">Create Role</button>
        </form>
        <ul className="list-grid">
          {roles.map((item) => (
            <li key={item.id}>
              <strong>{item.name}</strong>
              <p>{item.description || "No description"}</p>
              <p>Users: {item._count?.users || 0} | Rules: {item._count?.scopeRules || 0}</p>
              <button onClick={() => updateRole(item)}>Update</button>
              <button onClick={() => deleteRole(item.id)}>Delete</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Action Management</h2>
        <form className="grid-form" onSubmit={createAction}>
          <input value={actionName} onChange={(e) => setActionName(e.target.value)} placeholder="Action name" required />
          <select value={actionCategory} onChange={(e) => setActionCategory(e.target.value as ActionCategory)}>
            {Object.values(ActionCategory).map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <select value={riskLevel} onChange={(e) => setRiskLevel(e.target.value as RiskLevel)}>
            {Object.values(RiskLevel).map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <input
            value={docFields}
            onChange={(e) => setDocFields(e.target.value)}
            placeholder="Documentation fields (comma separated)"
            required
          />
          <input
            value={escalationContact}
            onChange={(e) => setEscalationContact(e.target.value)}
            placeholder="Escalation contact"
            required
          />
          <button type="submit">Create Action</button>
        </form>

        <ul className="list-grid">
          {actions.map((item) => (
            <li key={item.id}>
              <strong>{item.name}</strong>
              <p>{item.category} | {item.riskLevel}</p>
              <p>Escalation: {item.escalationContact}</p>
              <button onClick={() => updateEscalation(item)}>Update Escalation</button>
              <button onClick={() => deleteAction(item.id)}>Delete</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Scope Rules</h2>
        <form className="grid-form" onSubmit={createScopeRule}>
          <select value={ruleRoleId} onChange={(e) => setRuleRoleId(e.target.value)}>
            {roles.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
          <select value={ruleActionId} onChange={(e) => setRuleActionId(e.target.value)}>
            {actions.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
          <select value={rulePatientContext} onChange={(e) => setRulePatientContext(e.target.value as PatientContext)}>
            {Object.values(PatientContext).map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <input value={ruleCountry} onChange={(e) => setRuleCountry(e.target.value)} placeholder="Country" required />
          <input value={ruleState} onChange={(e) => setRuleState(e.target.value)} placeholder="State (optional)" />
          <select value={ruleDecision} onChange={(e) => setRuleDecision(e.target.value as DecisionStatus)}>
            {Object.values(DecisionStatus).map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <input value={ruleNotes} onChange={(e) => setRuleNotes(e.target.value)} placeholder="Notes" />
          <button type="submit">Create Rule</button>
        </form>

        <ul className="list-grid">
          {scopeRules.map((rule) => (
            <li key={rule.id}>
              <strong>{rule.role.name}</strong>
              <p>{rule.action.name}</p>
              <p>{rule.country}{rule.state ? ` / ${rule.state}` : ""} | {rule.patientContext}</p>
              <select
                value={rule.decision}
                onChange={(e) => updateRuleDecision(rule, e.target.value as DecisionStatus)}
              >
                {Object.values(DecisionStatus).map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
              <button onClick={() => deleteScopeRule(rule.id)}>Delete</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Audit Logs</h2>
        <a href="/api/admin/audit-logs/export" target="_blank" rel="noreferrer">
          Export CSV
        </a>
        <ul className="list-grid">
          {logs.map((log) => (
            <li key={log.id}>
              <strong>{new Date(log.createdAt).toLocaleString()}</strong>
              <p>{log.user.name} ({log.roleEvaluated})</p>
              <p>{log.action.name} [{log.action.category}]</p>
              <p>{log.decision} | {log.patientContext}</p>
              <p>{log.country}{log.state ? ` / ${log.state}` : ""}</p>
            </li>
          ))}
        </ul>
      </section>
    </Layout>
  );
}

import { DecisionStatus, PatientContext } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AnalyzerInput, AnalyzerOutput } from "@/lib/types";

type ScopeInput = AnalyzerInput & {
  roleId: string;
};

// Priority: state-specific rule, then country-level fallback.
export async function evaluateScenario(input: ScopeInput): Promise<AnalyzerOutput> {
  const action = await prisma.action.findUnique({ where: { id: input.actionId } });
  if (!action) {
    throw new Error("Action not found");
  }

  const normalizedCountry = input.country.trim();
  const normalizedState = input.state?.trim() || null;

  const scopedRule = normalizedState
    ? await prisma.scopeRule.findUnique({
        where: {
          roleId_actionId_patientContext_country_state: {
            roleId: input.roleId,
            actionId: input.actionId,
            patientContext: input.patientContext,
            country: normalizedCountry,
            state: normalizedState
          }
        }
      })
    : null;

  const countryFallbackRule = await prisma.scopeRule.findFirst({
    where: {
      roleId: input.roleId,
      actionId: input.actionId,
      patientContext: input.patientContext,
      country: normalizedCountry,
      OR: [{ state: null }, { state: "" }]
    }
  });

  const matchedRule = scopedRule || countryFallbackRule;

  const decision = matchedRule?.decision || DecisionStatus.NOT_ALLOWED;

  const escalationInstructions =
    decision === DecisionStatus.ALLOWED
      ? `No escalation needed. For ${action.riskLevel.toLowerCase()} risk actions, maintain standard audit documentation.`
      : decision === DecisionStatus.NEEDS_APPROVAL
        ? `Physician approval required before execution. Escalate to: ${action.escalationContact}.`
        : `Action prohibited for current role/scope. Escalate to compliance lead: ${action.escalationContact}.`;

  return {
    decision,
    documentationChecklist: Array.isArray(action.requiredDocumentation)
      ? (action.requiredDocumentation as string[])
      : [],
    escalationInstructions,
    actionCategory: action.category,
    riskLevel: action.riskLevel,
    matchedRuleNotes: matchedRule?.notes || null
  };
}

export const DEFAULT_COUNTRY = "India";
export const DEFAULT_PATIENT_CONTEXT: PatientContext = PatientContext.INPATIENT;

import { ActionCategory, DecisionStatus, PatientContext, RiskLevel } from "@prisma/client";

export type AuthTokenPayload = {
  userId: string;
  roleName: string;
  email: string;
};

export type AnalyzerInput = {
  scenarioDescription: string;
  actionId: string;
  patientContext: PatientContext;
  country: string;
  state?: string;
};

export type AnalyzerOutput = {
  decision: DecisionStatus;
  documentationChecklist: string[];
  escalationInstructions: string;
  actionCategory: ActionCategory;
  riskLevel: RiskLevel;
  matchedRuleNotes?: string | null;
};

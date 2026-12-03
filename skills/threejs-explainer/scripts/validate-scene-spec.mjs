#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const file = process.argv[2];

if (!file || file === "--help") {
  console.log("Usage: node validate-scene-spec.mjs <scene-spec.json>");
  process.exit(file ? 0 : 2);
}

const errors = [];
const allowed = {
  mode: new Set(["3d", "2d", "hybrid"]),
  relationshipType: new Set([
    "spatial-structure",
    "process-causality",
    "scale-proportion",
    "system-behavior",
    "abstract-state-space"
  ]),
  claimKind: new Set(["evidence", "inference", "design", "unknown"]),
  confidence: new Set(["high", "medium", "low", "unknown"]),
  scaleMode: new Set(["literal", "normalized", "logarithmic", "schematic"])
};

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function requireObject(value, path) {
  if (!isObject(value)) errors.push(`${path} must be an object`);
}

function requireArray(value, path, allowEmpty = false) {
  if (!Array.isArray(value)) {
    errors.push(`${path} must be an array`);
  } else if (!allowEmpty && value.length === 0) {
    errors.push(`${path} must not be empty`);
  }
}

function requireText(value, path) {
  if (typeof value !== "string" || value.trim() === "") {
    errors.push(`${path} must be non-empty text`);
  } else if (/replace with|replace this/i.test(value)) {
    errors.push(`${path} still contains template text`);
  }
}

function requireEnum(value, path, values) {
  if (!values.has(value)) {
    errors.push(`${path} must be one of: ${[...values].join(", ")}`);
  }
}

function collectIds(items, path) {
  const ids = new Set();
  if (!Array.isArray(items)) return ids;

  items.forEach((item, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isObject(item)) {
      errors.push(`${itemPath} must be an object`);
      return;
    }
    requireText(item.id, `${itemPath}.id`);
    if (typeof item.id === "string") {
      if (ids.has(item.id)) errors.push(`${itemPath}.id duplicates "${item.id}"`);
      ids.add(item.id);
    }
  });
  return ids;
}

function requireReferences(values, validIds, path) {
  requireArray(values, path, true);
  if (!Array.isArray(values)) return;
  values.forEach((id, index) => {
    if (!validIds.has(id)) errors.push(`${path}[${index}] references unknown id "${id}"`);
  });
}

let spec;
try {
  spec = JSON.parse(await readFile(resolve(file), "utf8"));
} catch (error) {
  console.error(`Cannot read valid JSON from ${file}: ${error.message}`);
  process.exit(1);
}

requireObject(spec, "$");
if (isObject(spec)) {
  requireText(spec.specVersion, "$.specVersion");
  requireText(spec.topic, "$.topic");

  requireObject(spec.audience, "$.audience");
  if (isObject(spec.audience)) {
    requireText(spec.audience.description, "$.audience.description");
    requireArray(spec.audience.priorKnowledge, "$.audience.priorKnowledge");
  }

  requireObject(spec.learningGoal, "$.learningGoal");
  if (isObject(spec.learningGoal)) {
    requireText(spec.learningGoal.action, "$.learningGoal.action");
    requireText(spec.learningGoal.statement, "$.learningGoal.statement");
    requireText(spec.learningGoal.misconception, "$.learningGoal.misconception");
  }

  requireObject(spec.representation, "$.representation");
  if (isObject(spec.representation)) {
    requireEnum(spec.representation.mode, "$.representation.mode", allowed.mode);
    requireEnum(
      spec.representation.relationshipType,
      "$.representation.relationshipType",
      allowed.relationshipType
    );
    requireText(spec.representation.why, "$.representation.why");
    requireText(spec.representation.rejectedAlternative, "$.representation.rejectedAlternative");
  }

  requireArray(spec.evidence, "$.evidence");
  const evidenceIds = collectIds(spec.evidence, "$.evidence");
  spec.evidence?.forEach((item, index) => {
    requireText(item.title, `$.evidence[${index}].title`);
    requireText(item.locator, `$.evidence[${index}].locator`);
  });

  requireArray(spec.claims, "$.claims");
  const claimIds = collectIds(spec.claims, "$.claims");
  spec.claims?.forEach((item, index) => {
    const path = `$.claims[${index}]`;
    requireText(item.text, `${path}.text`);
    requireEnum(item.kind, `${path}.kind`, allowed.claimKind);
    requireEnum(item.confidence, `${path}.confidence`, allowed.confidence);
    requireReferences(item.evidenceIds, evidenceIds, `${path}.evidenceIds`);
    if (item.kind === "evidence" && item.evidenceIds?.length === 0) {
      errors.push(`${path}.evidenceIds must cite evidence for an evidence claim`);
    }
  });

  requireArray(spec.concepts, "$.concepts");
  const conceptIds = collectIds(spec.concepts, "$.concepts");
  spec.concepts?.forEach((item, index) => {
    requireText(item.label, `$.concepts[${index}].label`);
    requireReferences(item.claimIds, claimIds, `$.concepts[${index}].claimIds`);
  });

  requireObject(spec.scene, "$.scene");
  if (isObject(spec.scene)) {
    requireEnum(spec.scene.scaleMode, "$.scene.scaleMode", allowed.scaleMode);
    requireArray(spec.scene.objects, "$.scene.objects");
    const objectIds = collectIds(spec.scene.objects, "$.scene.objects");
    spec.scene.objects?.forEach((item, index) => {
      const path = `$.scene.objects[${index}]`;
      if (!conceptIds.has(item.conceptId)) {
        errors.push(`${path}.conceptId references unknown id "${item.conceptId}"`);
      }
      requireText(item.form, `${path}.form`);
      requireText(item.encoding, `${path}.encoding`);
    });
    if (!objectIds.has(spec.scene.initialFocus)) {
      errors.push("$.scene.initialFocus must reference a scene object");
    }

    requireArray(spec.scene.relations, "$.scene.relations", true);
    spec.scene.relations?.forEach((item, index) => {
      const path = `$.scene.relations[${index}]`;
      requireText(item.type, `${path}.type`);
      requireText(item.meaning, `${path}.meaning`);
      if (!objectIds.has(item.from)) errors.push(`${path}.from references unknown object`);
      if (!objectIds.has(item.to)) errors.push(`${path}.to references unknown object`);
      if (item.from === item.to) errors.push(`${path} must not be a self-relation`);
    });

    requireObject(spec.scene.camera, "$.scene.camera");
    if (isObject(spec.scene.camera)) {
      requireText(spec.scene.camera.initialView, "$.scene.camera.initialView");
      requireArray(spec.scene.camera.allowedActions, "$.scene.camera.allowedActions");
    }
  }

  requireArray(spec.interactions, "$.interactions");
  collectIds(spec.interactions, "$.interactions");
  spec.interactions?.forEach((item, index) => {
    const path = `$.interactions[${index}]`;
    requireText(item.action, `${path}.action`);
    requireText(item.learningPurpose, `${path}.learningPurpose`);
    requireText(item.feedback, `${path}.feedback`);
  });

  requireObject(spec.understandingCheck, "$.understandingCheck");
  if (isObject(spec.understandingCheck)) {
    requireText(spec.understandingCheck.type, "$.understandingCheck.type");
    requireText(spec.understandingCheck.prompt, "$.understandingCheck.prompt");
    requireText(spec.understandingCheck.expectedEvidence, "$.understandingCheck.expectedEvidence");
  }

  requireObject(spec.accessibility, "$.accessibility");
  if (isObject(spec.accessibility)) {
    requireText(spec.accessibility.textEquivalent, "$.accessibility.textEquivalent");
    requireText(spec.accessibility.keyboardPath, "$.accessibility.keyboardPath");
    requireText(spec.accessibility.reducedMotion, "$.accessibility.reducedMotion");
  }

  requireObject(spec.constraints, "$.constraints");
  if (isObject(spec.constraints)) {
    requireArray(spec.constraints.targetViewports, "$.constraints.targetViewports");
    requireText(spec.constraints.performanceBudget, "$.constraints.performanceBudget");
    requireArray(spec.constraints.knownLimits, "$.constraints.knownLimits");
  }
}

if (errors.length > 0) {
  console.error(`Scene spec validation failed with ${errors.length} error(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Scene spec is structurally valid: ${resolve(file)}`);

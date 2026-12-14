import assert from "node:assert/strict"
import test from "node:test"
import {
  countCompletedQcChecks,
  EMPTY_QC_CHECKLIST,
  isQcChecklistComplete,
} from "../../modules/assembly/types"
import { extractAllowedRole } from "../admin/auth"

test("QC checklist validation blocks approval until all 6 checks pass", () => {
  assert.equal(countCompletedQcChecks(EMPTY_QC_CHECKLIST), 0)
  assert.equal(isQcChecklistComplete(EMPTY_QC_CHECKLIST), false)

  const partial = {
    ...EMPTY_QC_CHECKLIST,
    post_successful: true,
    ram_detected: true,
    storage_detected: true,
    gpu_seated: true,
    stress_test_passed: true,
    cable_management_passed: false,
  }
  assert.equal(countCompletedQcChecks(partial), 5)
  assert.equal(isQcChecklistComplete(partial), false)

  const complete = {
    ...partial,
    cable_management_passed: true,
  }
  assert.equal(countCompletedQcChecks(complete), 6)
  assert.equal(isQcChecklistComplete(complete), true)
})

test("extractAllowedRole allows super_admin, legacy admin, fulfillment_technician, qc_manager and rejects other roles", () => {
  assert.equal(
    extractAllowedRole({ id: "usr_1", metadata: { role: "admin" } }),
    "super_admin"
  )
  assert.equal(
    extractAllowedRole({ id: "usr_1b", metadata: { role: "super_admin" } }),
    "super_admin"
  )
  assert.equal(
    extractAllowedRole({
      id: "usr_2",
      metadata: { role: "fulfillment_technician" },
    }),
    "fulfillment_technician"
  )
  assert.equal(
    extractAllowedRole({
      id: "usr_2b",
      metadata: { role: "qc_manager" },
    }),
    "qc_manager"
  )
  // Default CLI admin user without metadata.role
  assert.equal(
    extractAllowedRole({ id: "usr_3", metadata: null }),
    "super_admin"
  )
  // Non-permitted role
  assert.equal(
    extractAllowedRole({ id: "usr_4", metadata: { role: "viewer" } }),
    null
  )
  assert.equal(
    extractAllowedRole({ id: "usr_5", metadata: { role: "merchandiser" } }),
    null
  )
  assert.equal(extractAllowedRole(null), null)
})

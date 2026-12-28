import { describe, expect, it } from "vitest";
import { getExtensionFunctionSchemas } from "../../extensions/function-schemas.js";
import {
  ExternalIssueSchema,
  IssueActorSchema,
  IssueGetUpdateSchemaInputSchema,
  IssueGetUpdateSchemaOutputSchema,
  IssueSearchIssuesInputSchema,
  IssueUpdateIssueInputSchema,
  IssueUpdateIssueOutputSchema,
} from "../../extensions/issue.js";

const requestId = "123e4567-e89b-42d3-a456-426614174000";
const baseIssue = {
  issueId: "issue-1",
  identifier: "ISS-1",
  title: "Example",
  url: "https://example.com/issues/1",
  state: "started" as const,
  providerState: { name: "In Progress" },
  createdAt: "2026-12-01T00:00:00Z",
};

describe("issue metadata, search filters, and update contract", () => {
  it("accepts optional assignees, tags, and priority on ExternalIssue", () => {
    expect(IssueActorSchema.safeParse({ id: "m-1", name: "Dumba", type: "user" }).success).toBe(
      true
    );
    expect(ExternalIssueSchema.safeParse(baseIssue).success).toBe(true);
    expect(
      ExternalIssueSchema.parse({
        ...baseIssue,
        assignees: [{ id: "m-1", name: "Dumba", type: "user" }],
        tags: [{ id: "t-1", name: "F-CDD" }],
        priority: { id: "3", name: "높음", value: 3 },
      })
    ).toMatchObject({
      assignees: [{ id: "m-1", name: "Dumba", type: "user" }],
      tags: [{ id: "t-1", name: "F-CDD" }],
      priority: { id: "3", name: "높음", value: 3 },
    });
    expect(
      ExternalIssueSchema.safeParse({
        ...baseIssue,
        assignees: [],
        tags: [],
        priority: null,
      }).success
    ).toBe(true);
    for (const invalid of [
      { ...baseIssue, tags: [{ id: "", name: "F-CDD" }] },
      { ...baseIssue, tags: [{ id: "t-1", name: "F-CDD", extra: true }] },
      { ...baseIssue, priority: { name: "" } },
      { ...baseIssue, assignees: [{ name: "Dumba", type: "manager" }] },
    ]) {
      expect(ExternalIssueSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("validates optional searchIssues filters and strips unknown keys", () => {
    expect(
      IssueSearchIssuesInputSchema.parse({
        query: "pdf",
        assigneeIds: ["m-1", "m-2"],
        states: ["started", "unstarted"],
        tagIds: ["t-1"],
        channelId: "spoof",
      })
    ).toEqual({
      query: "pdf",
      assigneeIds: ["m-1", "m-2"],
      states: ["started", "unstarted"],
      tagIds: ["t-1"],
    });
    for (const invalid of [
      { assigneeIds: [] },
      { assigneeIds: [" "] },
      { assigneeIds: ["m-1", "m-1"] },
      { states: [] },
      { states: ["review"] },
      { states: ["started", "started"] },
      { tagIds: [] },
      { tagIds: ["t-1", "t-1"] },
    ]) {
      expect(IssueSearchIssuesInputSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("validates getUpdateSchema input and output", () => {
    expect(
      IssueGetUpdateSchemaInputSchema.parse({
        issueId: "issue-1",
        page: { key: "assignees", since: "cursor-2" },
        managerId: "spoof",
      })
    ).toEqual({
      issueId: "issue-1",
      page: { key: "assignees", since: "cursor-2" },
    });
    for (const invalid of [
      {},
      { issueId: " " },
      { issueId: "issue-1", page: { key: "assignees" } },
    ]) {
      expect(IssueGetUpdateSchemaInputSchema.safeParse(invalid).success).toBe(false);
    }

    const available = {
      availability: "available" as const,
      accountRef: "channel:1:teamMember:10",
      stateToken: "token-v1",
      fields: [
        {
          key: "title",
          label: "Title",
          type: "text" as const,
          required: true,
          currentValue: "Bug",
        },
        {
          key: "tags",
          label: "Tags",
          type: "multiselect" as const,
          choices: [{ label: "F-CDD", value: "t-1" }],
          currentValue: ["t-1"],
          maxItems: 8,
          supportsPatch: true,
        },
      ],
    };
    expect(IssueGetUpdateSchemaOutputSchema.safeParse(available).success).toBe(true);
    // Legacy stored values may exceed current input bounds or contain newlines in text fields;
    // getUpdateSchema must still open the update form while keeping type and choiceType checks.
    expect(
      IssueGetUpdateSchemaOutputSchema.safeParse({
        ...available,
        fields: [
          {
            key: "title",
            label: "Title",
            type: "text",
            maxLength: 5,
            currentValue: "Legacy\nmultiline title",
          },
          {
            key: "assignees",
            label: "Assignees",
            type: "multiselect",
            choices: [
              { label: "A", value: "m-1" },
              { label: "B", value: "m-2" },
            ],
            maxItems: 1,
            currentValue: ["m-1", "m-2"],
          },
          {
            key: "estimate",
            label: "Estimate",
            type: "number",
            min: 1,
            max: 5,
            currentValue: 99,
          },
        ],
      }).success
    ).toBe(true);
    expect(
      IssueGetUpdateSchemaOutputSchema.safeParse({
        ...available,
        fields: [
          {
            key: "priority",
            label: "Priority",
            type: "select",
            choices: [{ label: "High", value: 3 }],
            currentValue: "3",
          },
        ],
      }).success
    ).toBe(false);
    expect(
      IssueGetUpdateSchemaOutputSchema.safeParse({
        availability: "externalOnly",
        reason: "Provider requires web UI",
        externalUrl: "https://example.com/issues/1/edit",
      }).success
    ).toBe(true);
    for (const invalid of [
      { ...available, stateToken: " " },
      {
        ...available,
        fields: [{ key: "state", label: "State", type: "select", choices: [] }],
      },
      {
        ...available,
        fields: [{ key: "title", label: "Title", type: "text", supportsPatch: true }],
      },
      {
        ...available,
        fields: [
          { key: "tags", label: "Tags", type: "multiselect", choices: [] },
          { key: "tags", label: "Tags 2", type: "multiselect", choices: [] },
        ],
      },
    ]) {
      expect(IssueGetUpdateSchemaOutputSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("validates updateIssue partial updates, clear, add/remove patches, and output", () => {
    const base = {
      issueId: "issue-1",
      accountRef: "channel:1:teamMember:10",
      stateToken: "token-v1",
      requestId,
    };
    expect(
      IssueUpdateIssueInputSchema.parse({
        ...base,
        title: "Updated",
        description: "",
        recoveryOnly: false,
        fields: [
          { key: "assignees", add: ["m-2"], remove: ["m-1"] },
          { key: "tags", add: ["t-1"] },
          { key: "priority", clear: true },
          { key: "followers", value: ["m-3"] },
        ],
        channelId: "spoof",
      })
    ).toEqual({
      ...base,
      title: "Updated",
      description: "",
      recoveryOnly: false,
      fields: [
        { key: "assignees", add: ["m-2"], remove: ["m-1"] },
        { key: "tags", add: ["t-1"] },
        { key: "priority", clear: true },
        { key: "followers", value: ["m-3"] },
      ],
    });

    expect(IssueUpdateIssueInputSchema.safeParse({ ...base, recoveryOnly: true }).success).toBe(
      true
    );

    for (const invalid of [
      base,
      { ...base, recoveryOnly: false },
      { ...base, title: "   " },
      { ...base, fields: [] },
      { ...base, fields: [{ key: "title", value: "x" }] },
      { ...base, fields: [{ key: "description", value: "x" }] },
      { ...base, fields: [{ key: "state", value: "completed" }] },
      { ...base, fields: [{ key: "tags" }] },
      { ...base, fields: [{ key: "tags", value: ["t-1"], add: ["t-2"] }] },
      { ...base, fields: [{ key: "tags", clear: true, remove: ["t-1"] }] },
      { ...base, fields: [{ key: "tags", clear: false }] },
      { ...base, fields: [{ key: "tags", add: ["t-1"], remove: ["t-1"] }] },
      { ...base, fields: [{ key: "tags", add: ["t-1"], remove: [1] }] },
      { ...base, fields: [{ key: "tags", add: [] }] },
      { ...base, fields: [{ key: "tags", add: ["t-1", "t-1"] }] },
      {
        ...base,
        fields: [
          { key: "tags", add: ["t-1"] },
          { key: "tags", remove: ["t-2"] },
        ],
      },
      { ...base, requestId: requestId.toUpperCase(), title: "Ok" },
    ]) {
      expect(IssueUpdateIssueInputSchema.safeParse(invalid).success).toBe(false);
    }

    expect(IssueUpdateIssueOutputSchema.safeParse({ issue: baseIssue }).success).toBe(true);

    const updateSchema = getExtensionFunctionSchemas().find(
      (fn) => fn.name === "extension.issue.core.updateIssue"
    );
    const fieldsItems = (
      updateSchema?.inputSchema["properties"] as Record<string, Record<string, unknown>>
    )?.["fields"]?.["items"] as Record<string, unknown>;
    expect(fieldsItems?.["oneOf"]).toHaveLength(3);
  });
});

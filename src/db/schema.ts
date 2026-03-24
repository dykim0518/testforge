import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  serial,
  boolean,
  index,
} from "drizzle-orm/pg-core";

// --- Projects ---

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  description: text("description"),
  isArchived: boolean("is_archived").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

// --- Folders (tree structure) ---

export const folders = pgTable(
  "folders",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    parentId: integer("parent_id"),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("idx_folders_project").on(table.projectId),
    index("idx_folders_parent").on(table.parentId),
  ],
);

// --- Test Cases ---

export type CaseStep = {
  order: number;
  action: string;
  expectedResult: string;
  data?: string;
};

export const testCases = pgTable(
  "test_cases",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    folderId: integer("folder_id").references(() => folders.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    precondition: text("precondition"),
    steps: jsonb("steps").$type<CaseStep[]>().default([]),
    priority: text("priority").notNull().default("medium"),
    caseType: text("case_type").notNull().default("manual"),
    status: text("status").notNull().default("active"),
    tags: text("tags").array().default([]),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("idx_cases_project").on(table.projectId),
    index("idx_cases_folder").on(table.folderId),
    index("idx_cases_status").on(table.status),
  ],
);

// --- Test Runs ---

export const testRuns = pgTable(
  "test_runs",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    environment: text("environment"),
    status: text("status").notNull().default("pending"),
    passedCount: integer("passed_count").notNull().default(0),
    failedCount: integer("failed_count").notNull().default(0),
    blockedCount: integer("blocked_count").notNull().default(0),
    skippedCount: integer("skipped_count").notNull().default(0),
    untestedCount: integer("untested_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("idx_runs_project").on(table.projectId),
    index("idx_runs_status").on(table.status),
    index("idx_runs_created").on(table.createdAt),
  ],
);

// --- Test Run Cases (linking runs to cases with snapshot) ---

export const testRunCases = pgTable(
  "test_run_cases",
  {
    id: serial("id").primaryKey(),
    runId: integer("run_id")
      .notNull()
      .references(() => testRuns.id, { onDelete: "cascade" }),
    caseId: integer("case_id")
      .notNull()
      .references(() => testCases.id, { onDelete: "cascade" }),
    caseSnapshot: jsonb("case_snapshot"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_run_cases_run").on(table.runId),
    index("idx_run_cases_case").on(table.caseId),
  ],
);

// --- Test Results ---

export type StepResult = {
  order: number;
  status: string;
  comment?: string;
};

export const testResults = pgTable(
  "test_results",
  {
    id: serial("id").primaryKey(),
    runCaseId: integer("run_case_id")
      .notNull()
      .references(() => testRunCases.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("untested"),
    comment: text("comment"),
    durationMs: integer("duration_ms"),
    stepResults: jsonb("step_results").$type<StepResult[]>(),
    defectRef: text("defect_ref"),
    testedAt: timestamp("tested_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_results_run_case").on(table.runCaseId),
    index("idx_results_status").on(table.status),
  ],
);

// --- Attachments ---

export const attachments = pgTable(
  "attachments",
  {
    id: serial("id").primaryKey(),
    resultId: integer("result_id").references(() => testResults.id, {
      onDelete: "cascade",
    }),
    fileName: text("file_name").notNull(),
    fileType: text("file_type").notNull(),
    fileSize: integer("file_size").notNull(),
    storageUrl: text("storage_url").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("idx_attachments_result").on(table.resultId)],
);
